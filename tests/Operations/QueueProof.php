<?php

use App\Commerce\Checkout;
use App\Commerce\PaymentMethods;
use App\Models\User;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;

require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
if (! $app->environment('testing') || config('database.default') !== 'pgsql' || ! str_contains(DB::getDatabaseName(), '_test')) {
    throw new RuntimeException('Use APP_ENV=testing and a dedicated local PostgreSQL test database.');
}
$base = config('database.connections.pgsql');
if (! in_array($base['host'], ['127.0.0.1', 'localhost', '::1'], true) && ! str_starts_with($base['host'], '/')) {
    throw new RuntimeException('The queue proof requires a local PostgreSQL server.');
}
function prove(bool $result, string $label): void
{
    if (! $result) {
        throw new RuntimeException($label);
    }
}
function awaitState(callable $check, int $seconds, string $failure): void
{
    $deadline = microtime(true) + $seconds;
    do {
        if ($check()) {
            return;
        }
        usleep(250_000);
    } while (microtime(true) < $deadline);
    throw new RuntimeException($failure);
}
function clockStamp(): string
{
    return (new DateTimeImmutable('now', new DateTimeZone('Africa/Addis_Ababa')))->format('Y-m-d H:i:s.v P');
}
umask(0077);
$nonce = bin2hex(random_bytes(8));
$database = 'birrcart_ops_'.$nonce;
$dir = sys_get_temp_dir().'/'.$database;
mkdir($dir, 0700);
$maintenance = DB::connection();
$created = false;
$processes = [];
try {
    $maintenance->statement('CREATE DATABASE '.$database);
    $created = true;
    config(['database.connections.proof' => array_replace($base, ['database' => $database, 'url' => null]),
        'database.default' => 'proof', 'commerce.chapa_enabled' => true, 'commerce.chapa_mode' => 'test', 'commerce.chapa_secret' => 'CHASECK_TEST-synthetic-proof']);
    prove(! PaymentMethods::chapaCredentialsReady('live'), 'A test key was accepted for a live attempt.');
    config(['commerce.chapa_mode' => 'live']);
    prove(! PaymentMethods::chapaCredentialsReady('live'), 'A test key enabled live checkout.');
    config(['commerce.chapa_mode' => 'test']);
    prove(Artisan::call('migrate', ['--force' => true]) === 0, 'Proof migration failed.');
    Queue::fake(); // Seed fixtures without enqueuing unrelated creation notifications.
    $product = DB::table('products')->insertGetId(['kind' => 'digital', 'slug' => 'proof-download', 'name' => 'Synthetic proof file', 'category' => 'Test', 'price_minor' => 15750, 'active' => true]);
    DB::table('digital_files')->insert(['product_id' => $product, 'name' => 'Proof.txt', 'path' => 'test-fixtures/proof.txt', 'disk' => 'local']);
    $user = User::factory()->create();
    $references = [];
    foreach ([1, 2] as $quantity) {
        $references[] = app(Checkout::class)->submit([$product => $quantity], ['name' => 'Test Buyer', 'email' => 'proof@example.test', 'method' => 'chapa',
            'checkout_token' => (string) Str::uuid(), 'quoted_total_minor' => 15750 * $quantity], $user->id, null);
    }
    [$withCallback, $withoutCallback] = $references;
    file_put_contents($dir.'/responses.json', json_encode([$withCallback => '157.50', $withoutCallback => '315.00'], JSON_THROW_ON_ERROR));
    $env = ['APP_ENV' => 'testing', 'DB_CONNECTION' => 'pgsql', 'DB_DATABASE' => $database, 'DB_URL' => '', 'CACHE_STORE' => 'database', 'SESSION_DRIVER' => 'database',
        'DB_QUEUE_CONNECTION' => 'pgsql', 'DB_QUEUE_TABLE' => 'jobs', 'QUEUE_CONNECTION' => 'database', 'MAIL_MAILER' => 'array', 'LOG_CHANNEL' => 'stderr',
        'DB_HOST' => $base['host'], 'DB_PORT' => (string) $base['port'], 'DB_USERNAME' => $base['username'], 'DB_PASSWORD' => (string) $base['password'],
        'APP_KEY' => 'base64:'.base64_encode(random_bytes(32)), 'CHAPA_ENABLED' => 'true', 'CHAPA_MODE' => 'test', 'CHAPA_SECRET' => 'CHASECK_TEST-synthetic-proof',
        'BIRRCART_PROOF_RESPONSES' => $dir.'/responses.json'];
    $start = function (array $args) use (&$processes, $env): Process {
        $process = new Process($args, base_path(), $env);
        $process->setTimeout(null);
        $process->disableOutput();
        $process->start();
        $processes[] = $process;

        return $process;
    };
    $socket = stream_socket_server('tcp://127.0.0.1:0');
    $listen = stream_socket_get_name($socket, false);
    fclose($socket);
    $server = $start([PHP_BINARY, '-S', $listen, '-t', 'public', 'public/index.php']);
    awaitState(function () use ($listen, $server) {
        prove($server->isRunning(), 'HTTP server stopped before callback.');
        $socket = @stream_socket_client('tcp://'.$listen, $number, $message, .25);
        if ($socket === false) {
            return false;
        }
        fclose($socket);

        return true;
    }, 10, 'HTTP server failed to start.');
    $http = new Process(['curl', '--silent', '--show-error', '--max-time', '10', '--output', '/dev/null', '--write-out', '%{http_code}',
        'http://'.$listen.'/payments/chapa/'.$withCallback.'/callback']);
    $http->mustRun();
    prove($http->getOutput() === '204', 'Expected a completed 204 callback response.');
    $evidence = ['callback_http_204_received_at' => clockStamp(), 'queued_after_response' => DB::table('jobs')->count(),
        'entitlements_after_response' => DB::table('entitlements')->count()];
    prove($evidence['queued_after_response'] === 1 && $evidence['entitlements_after_response'] === 0, 'Verification ran inside the request or no job was persisted.');
    $server->stop();
    $worker = $start([PHP_BINARY, 'tests/Operations/FakeProviderWorker.php']);
    $paid = fn (string $ref): bool => DB::table('orders')->where('reference', $ref)->where('payment_status', 'verified')->exists();
    awaitState(fn () => $worker->isRunning() && $paid($withCallback), 25, 'The independent worker failed to confirm the callback order.');
    $evidence['first_worker_confirmation_at'] = clockStamp();
    prove(! $paid($withoutCallback), 'The second order should await scheduled reconciliation.');
    $evidence['scheduler_started_at'] = clockStamp();
    $scheduler = $start([PHP_BINARY, 'artisan', 'schedule:work']);
    // The real store schedule runs every five minutes. Only the database is observed while waiting.
    awaitState(function () use ($scheduler, $worker, $paid, $withoutCallback) {
        prove($scheduler->isRunning() && $worker->isRunning(), 'Scheduler or worker stopped unexpectedly.');

        return $paid($withoutCallback);
    }, 335, 'Scheduled reconciliation failed to confirm the missing-callback order.');
    $evidence['unattended_second_confirmation_at'] = clockStamp();
    $notices = fn () => DB::table('order_updates')->join('order_events', 'order_events.id', '=', 'order_updates.event_id')->where('event', 'payment_verified')->count();
    awaitState(fn () => DB::table('jobs')->count() === 0 && $notices() === 2, 15, 'Notification jobs did not drain.');
    $evidence += ['verified_orders' => DB::table('orders')->where('payment_status', 'verified')->count(), 'entitlements' => DB::table('entitlements')->count(),
        'failed_jobs' => DB::table('failed_jobs')->count(), 'payment_notices' => $notices()];
    prove($evidence['verified_orders'] === 2 && $evidence['entitlements'] === 2 && $evidence['failed_jobs'] === 0 && $evidence['payment_notices'] === 2, 'Final database counts failed.');
    echo json_encode($evidence, JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR).PHP_EOL;
} finally {
    foreach (array_reverse($processes) as $process) {
        $process->stop(2);
    }
    DB::purge('proof');
    if ($created) {
        $maintenance->statement('DROP DATABASE '.$database.' WITH (FORCE)');
    }
    if (file_exists($dir.'/responses.json')) {
        unlink($dir.'/responses.json');
    }
    rmdir($dir);
}
