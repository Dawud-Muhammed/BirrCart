<?php

/**
 * Start with APP_ENV=testing DB_DATABASE=birrcart_test php tests/Concurrency/RewardRedemption.php.
 * Two independent PHP processes must block on the same database row before either can redeem.
 */

use App\Growth\Programs;
use App\Models\User;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\Process\Process;

require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

if (! $app->environment('testing') || config('database.default') !== 'pgsql' || ! str_contains(config('database.connections.pgsql.database'), '_test')) {
    throw new RuntimeException('This check requires an explicit PostgreSQL test database.');
}
$worker = ($argv[1] ?? '') === 'worker';
$schema = $worker ? $argv[2] : 'reward_race_'.bin2hex(random_bytes(6));
if (! preg_match('/^reward_race_[0-9a-f]{12}$/D', $schema)) {
    throw new RuntimeException('Invalid test schema.');
}
if (! $worker) {
    DB::statement("CREATE SCHEMA {$schema}");
}
config(['database.connections.pgsql.search_path' => $schema]);
DB::purge('pgsql');

if ($worker) {
    DB::selectOne("SELECT set_config('application_name', ?, false)", [$schema]);
    try {
        app(Programs::class)->redeemReward('BC-RACE', (int) $argv[3], (int) $argv[4], 300);
        echo 'redeemed';
    } catch (ValidationException $e) {
        echo 'unavailable';
    }
    exit;
}

$workers = [];
try {
    if (Artisan::call('migrate', ['--force' => true]) !== 0) {
        throw new RuntimeException('Could not initialize private test schema.');
    }
    $user = User::factory()->create();
    $prize = DB::table('prizes')->insertGetId(['name' => 'Example', 'name_am' => 'ምሳሌ', 'kind' => 'discount', 'value_minor' => 100, 'weight' => 10000]);
    DB::table('spins')->insert(['user_id' => $user->id, 'prize_id' => $prize, 'label' => 'Example', 'label_am' => 'ምሳሌ', 'kind' => 'discount',
        'value_minor' => 100, 'code' => 'BC-RACE', 'expires_at' => now()->addDay()]);
    $orders = [];
    foreach (range(1, 2) as $number) {
        $orders[] = DB::table('orders')->insertGetId(['reference' => 'race-'.$number, 'checkout_token' => Str::uuid(), 'user_id' => $user->id,
            'name' => 'Buyer', 'email' => 'example@example.test', 'subtotal_minor' => 300, 'total_minor' => 200, 'discount_minor' => 100, 'delivery_minor' => 0]);
    }
    DB::beginTransaction();
    DB::table('spins')->where('code', 'BC-RACE')->lockForUpdate()->firstOrFail();
    foreach ($orders as $order) {
        $process = new Process([PHP_BINARY, __FILE__, 'worker', $schema, (string) $user->id, (string) $order]);
        $process->setTimeout(20);
        $process->start();
        $workers[] = $process;
    }
    $deadline = microtime(true) + 15;
    do {
        // Refresh the stats snapshot inside this transaction to observe both lock waiters.
        DB::select('SELECT pg_stat_clear_snapshot()');
        $blocked = (int) DB::selectOne("SELECT count(*) as n FROM pg_stat_activity WHERE application_name=? AND wait_event_type='Lock'", [$schema])->n;
        if ($blocked === 2) {
            break;
        }
        usleep(20000);
    } while (microtime(true) < $deadline);
    DB::commit();
    if ($blocked !== 2) {
        throw new RuntimeException('The two workers did not overlap at the locked reward row.');
    }
    $results = [];
    foreach ($workers as $process) {
        if ($process->wait() !== 0) {
            throw new RuntimeException('Reward worker failed.');
        }
        $results[] = trim($process->getOutput());
    }
    sort($results);
    if ($results !== ['redeemed', 'unavailable'] || DB::table('spins')->whereIn('order_id', $orders)->whereNotNull('redeemed_at')->count() !== 1) {
        throw new RuntimeException('Concurrent redemption invariant failed.');
    }
    echo "PASS: Two PostgreSQL lock waiters, one completed redemption, one rejected redemption.\n";
} finally {
    if (DB::transactionLevel()) {
        DB::rollBack();
    }
    foreach ($workers as $process) {
        $process->stop();
    }
    DB::statement("DROP SCHEMA {$schema} CASCADE");
}
