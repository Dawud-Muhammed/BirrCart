<?php

use App\Commerce\Checkout;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\Concurrency;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

uses(TestCase::class, DatabaseMigrations::class);

it('serializes competing PostgreSQL reservations for the last unit', function () {
    $database = DB::connection()->getDatabaseName();
    expect(app()->environment('testing'))->toBeTrue();
    $product = DB::table('products')->insertGetId(['name' => 'Limited sample', 'slug' => 'limited-sample', 'category' => 'Demo',
        'kind' => 'physical', 'active' => true, 'stock' => 1, 'price_minor' => 1200]);
    $zone = DB::table('delivery_zones')->insertGetId(['name' => 'Example', 'fee_minor' => 100, 'active' => true]);

    $purchase = competingCommercePurchase($product, $zone, $database);
    $results = Concurrency::driver('process')->run([$purchase, $purchase]);
    expect($results)->toContain('reserved', 'sold_out')
        ->and(DB::table('reserved_stock')->sum('quantity'))->toBe(1)
        ->and(DB::table('products')->where('id', $product)->value('stock'))->toBe(0);
});

function competingCommercePurchase(int $product, int $zone, string $database): Closure
{
    // Separate PHP processes and committed rows exercise real database locks across connections.
    return static function () use ($product, $zone, $database): string {
        if (! app()->environment('testing') || DB::connection()->getDatabaseName() !== $database) {
            throw new RuntimeException('Concurrency test worker did not inherit the isolated test database.');
        }
        config(['commerce.sandbox_enabled' => true, 'queue.default' => 'database']);
        try {
            app(Checkout::class)->submit([$product => 1], [
                'checkout_token' => (string) Str::uuid(), 'name' => 'Sample customer', 'email' => 'sample@example.test',
                'phone' => '0911223344', 'zone_id' => $zone, 'address' => 'Sample street', 'method' => 'sandbox', 'quoted_total_minor' => 1300,
            ], null, null);

            return 'reserved';
        } catch (ValidationException $exception) {
            if (! isset($exception->errors()['cart'])) {
                throw $exception;
            }

            return 'sold_out';
        }
    };
}
