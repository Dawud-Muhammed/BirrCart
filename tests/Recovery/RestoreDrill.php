<?php

use App\Commerce\Checkout;
use App\Commerce\Order;
use App\Commerce\OrderLifecycle;
use App\Http\Controllers\Commerce\OrderController;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;

require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
if (! $app->environment('testing') || config('database.default') !== 'pgsql' || ! str_contains(DB::getDatabaseName(), '_test')) {
    throw new RuntimeException('Use APP_ENV=testing and a dedicated PostgreSQL test database.');
}
umask(0077);
Http::preventStrayRequests();
$maintenance = DB::connection();
$config = config('database.connections.pgsql');
$pgEnv = [
    'PGHOST' => (string) $config['host'], 'PGPORT' => (string) $config['port'],
    'PGUSER' => (string) $config['username'], 'PGPASSWORD' => (string) $config['password'],
];
$nonce = bin2hex(random_bytes(8));
$dir = sys_get_temp_dir().'/birrcart_restore_'.$nonce;
$source = 'bc_drill_source_'.$nonce;
$restore = 'bc_drill_restore_'.$nonce;
$created = [];
$started = microtime(true);
File::makeDirectory($dir, 0700);
function drillCommand(array $args, array $environment = []): void
{
    $process = new Process($args, null, $environment);
    $process->setTimeout(90);
    $process->run();
    if (! $process->isSuccessful()) {
        // Deliberately avoid echoing arguments or database connection data.
        throw new RuntimeException($args[0].' failed with exit code '.$process->getExitCode());
    }
}
function drillUse(string $name, array $base, string $files): void
{
    config(['database.connections.drill' => array_replace($base, ['database' => $name, 'url' => null]),
        'database.default' => 'drill', 'filesystems.disks.local.root' => $files, 'filesystems.default' => 'local',
        'queue.default' => 'database', 'queue.connections.database.connection' => 'drill', 'session.driver' => 'array', 'cache.default' => 'array',
        'commerce.sandbox_enabled' => true, 'commerce.chapa_enabled' => false, 'commerce.manual_enabled' => false]);
    DB::purge('drill');
    Storage::forgetDisk('local');
}
function requireDrill(bool $success, string $message): void
{
    if (! $success) {
        throw new RuntimeException($message);
    }
}
try {
    foreach ([$source, $restore] as $database) {
        $maintenance->statement("CREATE DATABASE {$database}");
        $created[] = $database;
    }
    $sourceFiles = $dir.'/source-files';
    $restoreFiles = $dir.'/restored-files';
    File::makeDirectory($sourceFiles, 0700);
    File::makeDirectory($restoreFiles, 0700);
    drillUse($source, $config, $sourceFiles);
    requireDrill(Artisan::call('migrate', ['--force' => true]) === 0, 'Source migration failed.');
    $buyer = User::factory()->create();
    $digital = DB::table('products')->insertGetId(['name' => 'Drill file', 'slug' => 'drill-file', 'category' => 'Drill', 'kind' => 'digital', 'price_minor' => 12000, 'active' => true]);
    $physical = DB::table('products')->insertGetId(['name' => 'Drill paper', 'slug' => 'drill-paper', 'category' => 'Drill', 'kind' => 'physical', 'price_minor' => 25000, 'stock' => 3, 'active' => true]);
    $zone = DB::table('delivery_zones')->insertGetId(['name' => 'Drill area', 'fee_minor' => 2500, 'active' => true]);
    $bytes = "BirrCart synthetic restore fixture\n";
    $expected = hash('sha256', $bytes);
    $path = 'products/drill/fixture.txt';
    requireDrill(Storage::disk('local')->put($path, $bytes, 'private'), 'Could not write the synthetic private object.');
    DB::table('digital_files')->insert(['product_id' => $digital, 'disk' => 'local', 'path' => $path, 'name' => 'fixture.txt', 'active' => true]);
    $reference = app(Checkout::class)->submit([$digital => 1, $physical => 1], ['checkout_token' => (string) Str::uuid(), 'name' => 'Synthetic Buyer',
        'email' => 'restore@example.test', 'phone' => '0000000000', 'address' => 'Synthetic address', 'zone_id' => $zone, 'method' => 'sandbox', 'quoted_total_minor' => 39500], $buyer->id, null);
    $orderId = DB::table('orders')->where('reference', $reference)->value('id');
    app(OrderLifecycle::class)->settle($orderId, 'drill-simulation');
    $tables = ['products', 'users', 'orders', 'order_lines', 'payment_attempts', 'order_events', 'reserved_stock', 'shipments', 'entitlements', 'digital_files', 'jobs'];
    $counts = [];
    foreach ($tables as $table) {
        $counts[$table] = DB::table($table)->count();
    }
    // Exclusive synthetic source has no writers between the PostgreSQL and file snapshots.
    drillCommand(['pg_dump', '--format=custom', '--no-owner', '--no-acl', '--file='.$dir.'/database.dump', $source], $pgEnv);
    drillCommand(['tar', '-cf', $dir.'/private.tar', '-C', $sourceFiles, '.']);
    drillCommand(['pg_restore', '--exit-on-error', '--single-transaction', '--no-owner', '--no-acl', '--dbname='.$restore, $dir.'/database.dump'], $pgEnv);
    drillCommand(['tar', '-xf', $dir.'/private.tar', '-C', $restoreFiles]);
    drillUse($restore, $config, $restoreFiles);
    foreach ($counts as $table => $count) {
        requireDrill(DB::table($table)->count() === $count, 'Restored record counts differ for '.$table);
    }
    $order = Order::query()->where('reference', $reference)->firstOrFail();
    requireDrill($order->payment_status === 'verified' && $order->total_minor === 39500, 'Restored payment or amount failed verification.');
    requireDrill(DB::table('products')->where('id', $physical)->value('stock') === 2, 'Physical stock did not survive restore.');
    requireDrill(DB::table('shipments')->where('order_id', $order->id)->value('status') === 'pending', 'Delivery state did not survive restore.');
    $entitlement = (int) DB::table('entitlements')->where('order_id', $order->id)->value('id');
    Auth::setUser(User::query()->findOrFail($buyer->id));
    $response = app(OrderController::class)->download($order, $entitlement);
    ob_start();
    $response->sendContent();
    $returned = ob_get_clean();
    requireDrill(is_string($returned) && hash_equals($expected, hash('sha256', $returned)), 'Recovered download bytes failed their checksum.');
    Auth::setUser(User::factory()->create());
    $denied = false;
    try {
        app(OrderController::class)->download($order, $entitlement);
    } catch (AuthorizationException) {
        $denied = true;
    }
    requireDrill($denied, 'A different customer could access the restored file.');
    echo json_encode(['result' => 'passed', 'tables_compared' => count($tables), 'orders' => $counts['orders'], 'order_lines' => $counts['order_lines'],
        'entitlements' => $counts['entitlements'], 'queued_jobs' => $counts['jobs'], 'private_files_verified' => 1, 'other_customer_denied' => true,
        'synthetic_total_minor' => 39500, 'elapsed_seconds' => round(microtime(true) - $started, 2)], JSON_THROW_ON_ERROR).PHP_EOL;
} finally {
    DB::disconnect('drill');
    foreach ($created as $database) {
        $maintenance->statement("DROP DATABASE {$database} WITH (FORCE)");
    }
    File::deleteDirectory($dir);
}
