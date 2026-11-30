<?php

use App\Commerce\CartQuote;
use App\Commerce\Chapa;
use App\Commerce\Checkout;
use App\Commerce\OrderLifecycle;
use App\Jobs\ReconcilePayment;
use App\Models\User;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    config(['commerce.sandbox_enabled' => true, 'commerce.manual_enabled' => true, 'commerce.manual_instructions' => 'Demo transfer only',
        'commerce.allow_cancellation' => true, 'commerce.allow_refund_recording' => true]);
    $product = fn (string $kind, int $price, int $stock = 0) => DB::table('products')->insertGetId([
        'kind' => $kind, 'name' => ucfirst($kind).' item', 'slug' => $kind, 'category' => 'Studio', 'active' => true, 'stock' => $stock, 'price_minor' => $price,
    ]);
    $this->physical = $product('physical', 62000, 2);
    $this->digital = $product('digital', 17550);
    $this->service = $product('service', 40000);
    $this->bundle = $product('bundle', 75000);
    DB::table('bundle_items')->insert([['bundle_id' => $this->bundle, 'product_id' => $this->physical, 'quantity' => 1],
        ['bundle_id' => $this->bundle, 'product_id' => $this->digital, 'quantity' => 1]]);
    Storage::fake('local');
    Storage::disk('local')->put('private-sample.txt', 'Purchased sample');
    DB::table('digital_files')->insert(['product_id' => $this->digital, 'name' => 'Study notes.txt', 'path' => 'private-sample.txt']);
    $this->zone = DB::table('delivery_zones')->insertGetId(['name' => 'Sample Bole', 'fee_minor' => 6500, 'active' => true]);
    $this->data = ['checkout_token' => (string) Str::uuid(), 'name' => 'Example Buyer', 'email' => 'buyer@example.test', 'phone' => '0911000000',
        'zone_id' => $this->zone, 'address' => 'Demo street 5', 'method' => 'sandbox', 'quoted_total_minor' => 86050];
});

it('checks out a guest mixed bag, replays without extra stock changes, and unlocks files exactly once', function () {
    $this->post('/cart/items', ['product_id' => $this->physical, 'quantity' => 1])->assertRedirect();
    $this->post('/cart/items', ['product_id' => $this->digital, 'quantity' => 1])->assertRedirect();
    $this->postJson('/checkout/quote', ['zone_id' => $this->zone])->assertJsonPath('total_minor', 86050);
    $this->get('/checkout')->assertOk();
    $this->data['checkout_token'] = session('checkout_token');
    $this->post('/checkout', $this->data)->assertRedirect();
    $order = DB::table('orders')->firstOrFail();
    $this->post('/checkout', $this->data)->assertRedirect('/orders/'.$order->reference);
    expect(DB::table('orders')->count())->toBe(1)->and(DB::table('products')->where('id', $this->physical)->value('stock'))->toBe(1);
    $this->get('/orders/'.$order->reference)->assertOk()->assertInertia(fn (Assert $page) => $page->where('order.payment_status', 'pending')->has('downloads', 0));
    $this->post('/orders/'.$order->reference.'/sandbox-pay')->assertRedirect();
    $this->post('/orders/'.$order->reference.'/sandbox-pay')->assertRedirect();
    expect(DB::table('entitlements')->count())->toBe(1)->and(DB::table('orders')->value('status'))->toBe('processing');
    $signed = URL::temporarySignedRoute('commerce.download', now()->addMinutes(5), ['order' => $order->reference, 'entitlement' => DB::table('entitlements')->value('id')]);
    $this->get($signed)->assertDownload('Study notes.txt');
    $this->travel(6)->minutes();
    $this->get($signed)->assertForbidden();
    $this->travelBack();
    $this->app['session']->flush();
    $this->get('/orders/'.$order->reference)->assertForbidden();
    $this->actingAs(User::factory()->create())->get($signed)->assertForbidden();
});

it('expands bundles, enforces stock and area, and rejects a stale or tampered total before reserving', function () {
    $quotes = app(CartQuote::class);
    expect($quotes->calculate([$this->bundle => 1], $this->zone, null, null)['cart']['total_minor'])->toBe(81500);
    expect($quotes->calculate([$this->digital => 1], $this->zone, null, null)['cart']['delivery_minor'])->toBe(0);
    expect($quotes->calculate([$this->physical => 2, $this->bundle => 1], $this->zone, null, null)['cart']['issues'])->not->toBeEmpty();
    $this->data['zone_id'] = 99999;
    expect(fn () => app(Checkout::class)->submit([$this->physical => 1], $this->data, null, null))->toThrow(ValidationException::class);
    $this->data['zone_id'] = $this->zone;
    $this->data['quoted_total_minor'] = 1;
    expect(fn () => app(Checkout::class)->submit([$this->physical => 1], $this->data, null, null))->toThrow(ValidationException::class);
    expect(DB::table('orders')->count())->toBe(0);
    DB::table('promotions')->insert(['product_id' => $this->digital, 'name' => 'Daily', 'price_minor' => 1000, 'starts_at' => now()->subDay(), 'ends_at' => now()->addMinute(), 'active' => true]);
    expect($quotes->calculate([$this->digital => 1], null, null, null)['cart']['total_minor'])->toBe(1000);
    $this->travel(2)->minutes();
    expect($quotes->calculate([$this->digital => 1], null, null, null)['cart']['total_minor'])->toBe(17550);
});

it('removes the old courier immediately and completes independent service and shipment work', function () {
    $customer = User::factory()->create();
    $this->data['service_brief'] = 'Design a demo flyer';
    $this->data['quoted_total_minor'] = 121500;
    $ref = app(Checkout::class)->submit([$this->bundle => 1, $this->service => 1], $this->data, $customer->id, null);
    $id = DB::table('orders')->value('id');
    app(OrderLifecycle::class)->settle($id, 'demo-settled');
    $owner = User::factory()->create(['role' => 'owner', 'two_factor_confirmed_at' => now()]);
    $old = User::factory()->create(['role' => 'delivery']);
    $new = User::factory()->create(['role' => 'delivery']);
    $base = '/owner/orders/'.$ref;
    $this->actingAs($owner)->withSession(['mfa.user_id' => $owner->id])->post($base.'/assignment', ['staff_id' => $old->id])->assertRedirect();
    $this->actingAs($old)->get('/delivery')->assertInertia(fn (Assert $p) => $p->has('assignments', 1)->missing('assignments.0.email'));
    $this->actingAs($owner)->post($base.'/assignment', ['staff_id' => $new->id])->assertRedirect();
    $this->actingAs($old)->get('/delivery')->assertInertia(fn (Assert $p) => $p->has('assignments', 0));
    $this->post('/delivery/'.$ref, ['status' => 'out_for_delivery'])->assertNotFound();
    $this->actingAs($new)->post('/delivery/'.$ref, ['status' => 'out_for_delivery'])->assertRedirect();
    $this->post('/delivery/'.$ref, ['status' => 'failed'])->assertSessionHasErrors('reason');
    $this->post('/delivery/'.$ref, ['status' => 'failed', 'reason' => 'Door closed'])->assertRedirect();
    $this->post('/delivery/'.$ref, ['status' => 'out_for_delivery'])->assertRedirect();
    $this->post('/delivery/'.$ref, ['status' => 'delivered'])->assertRedirect();
    expect(DB::table('orders')->value('status'))->toBe('processing');
    $service = $base.'/services/'.DB::table('service_orders')->value('id');
    $this->actingAs($owner)->post($service, ['status' => 'processing'])->assertRedirect();
    $this->post($service, ['status' => 'completed'])->assertRedirect();
    expect(DB::table('orders')->value('status'))->toBe('completed');
    $this->post($base.'/close', ['action' => 'refund', 'reason' => 'Confirmed ledger transfer Demo 210'])->assertRedirect();
    expect(DB::table('entitlements')->value('revoked_at'))->not->toBeNull();
    $this->actingAs($new)->get($base)->assertForbidden();
});

it('requires independent manual verification, restores rejected stock once, and keeps an audit trail', function () {
    $customer = User::factory()->create();
    $owner = User::factory()->create(['role' => 'owner', 'two_factor_confirmed_at' => now()]);
    $this->data['method'] = 'manual';
    $this->data['quoted_total_minor'] = 81500;
    $ref = app(Checkout::class)->submit([$this->bundle => 1], $this->data, $customer->id, null);
    $this->actingAs($customer)->post('/orders/'.$ref.'/evidence', ['evidence' => 'submitted reference'])->assertRedirect();
    expect(DB::table('entitlements')->count())->toBe(0);
    $base = '/owner/orders/'.$ref.'/review';
    $this->actingAs($owner)->withSession(['mfa.user_id' => $owner->id])->post($base, [
        'decision' => 'approve', 'currency' => 'ETB', 'amount_minor' => 1, 'reference' => 'SETTLED123', 'note' => 'Ledger check',
    ])->assertSessionHasErrors('payment');
    $this->post($base, ['decision' => 'reject', 'note' => 'No matching transfer'])->assertRedirect();
    $this->post($base, ['decision' => 'reject', 'note' => 'No matching transfer'])->assertRedirect();
    expect(DB::table('products')->where('id', $this->physical)->value('stock'))->toBe(2);
    expect(DB::table('payment_attempts')->value('reviewer_id'))->toBe($owner->id);
});

it('checks Chapa on the server and refuses mismatched, pending and unavailable results', function () {
    config(['commerce.chapa_enabled' => true, 'commerce.chapa_mode' => 'test', 'commerce.chapa_secret' => 'CHASECK_TEST-synthetic']);
    $this->data['method'] = 'chapa';
    $this->data['quoted_total_minor'] = 17550;
    $ref = app(Checkout::class)->submit([$this->digital => 1], $this->data, null, null);
    $attempt = DB::table('payment_attempts')->firstOrFail();
    $data = ['tx_ref' => $ref, 'currency' => 'ETB', 'mode' => 'test', 'status' => 'success', 'reference' => 'chapa-demo', 'amount' => '175.50'];
    $sequence = Http::sequence()->push([], 404)->push([], 503);
    foreach ([['currency' => 'USD'], ['tx_ref' => 'other-order'], ['mode' => 'live'], ['amount' => '175.49'], ['status' => 'pending'], ['status' => 'failed'], []] as $change) {
        $sequence->push(['status' => 'success', 'data' => array_merge($data, $change)]);
    }
    Http::fake(['https://api.chapa.co/v1/transaction/verify/*' => $sequence]);
    Queue::fake();
    $this->get('/payments/chapa/'.$ref.'/callback?status=success')->assertNoContent();
    Queue::assertPushed(ReconcilePayment::class);
    $gateway = app(Chapa::class);
    $gateway->verify($attempt->id);
    expect(fn () => $gateway->verify($attempt->id))->toThrow(RuntimeException::class);
    foreach (range(1, 5) as $i) {
        $gateway->verify($attempt->id);
        expect(DB::table('entitlements')->count())->toBe(0);
    }
    $gateway->verify($attempt->id);
    expect(DB::table('orders')->value('payment_status'))->toBe('failed');
    $gateway->verify($attempt->id);
    $gateway->verify($attempt->id);
    expect(DB::table('entitlements')->count())->toBe(1)->and(DB::table('orders')->value('status'))->toBe('completed');
});

it('closes hosted checkout after commit before releasing reserved inventory', function () {
    config(['app.url' => 'https://shop.example.test/']);
    config(['commerce.chapa_enabled' => true, 'commerce.chapa_mode' => 'test', 'commerce.chapa_secret' => 'CHASECK_TEST-synthetic']);
    $customer = User::factory()->create();
    $owner = User::factory()->create(['role' => 'owner', 'two_factor_confirmed_at' => now()]);
    $this->data['method'] = 'chapa';
    $this->data['quoted_total_minor'] = 68500;
    $ref = app(Checkout::class)->submit([$this->physical => 1], $this->data, $customer->id, null);
    $attempt = DB::table('payment_attempts')->firstOrFail();
    Http::fake([
        'https://api.chapa.co/v1/transaction/initialize' => Http::response(['status' => 'success', 'data' => ['checkout_url' => 'https://checkout.chapa.co/checkout/payment/synthetic']]),
        'https://api.chapa.co/v1/transaction/verify/*' => Http::response([], 404),
        'https://api.chapa.co/v1/transaction/cancel/*' => Http::response(['status' => 'success']),
    ]);
    $this->actingAs($customer)->post('/orders/'.$ref.'/pay')->assertRedirect('https://checkout.chapa.co/checkout/payment/synthetic');
    $this->post('/orders/'.$ref.'/pay')->assertRedirect('https://checkout.chapa.co/checkout/payment/synthetic');
    Http::assertSentCount(1);
    Http::assertSent(fn (Request $request) => $request['callback_url'] === 'https://shop.example.test/payments/chapa/'.$ref.'/callback'
        && $request['return_url'] === 'https://shop.example.test/orders/'.$ref);
    Queue::fake();
    $this->actingAs($owner)->withSession(['mfa.user_id' => $owner->id])->post('/owner/orders/'.$ref.'/close', ['action' => 'cancel', 'reason' => 'Customer requested cancellation'])->assertRedirect();
    expect(DB::table('orders')->value('status'))->toBe('pending_payment')->and(DB::table('products')->where('id', $this->physical)->value('stock'))->toBe(1);
    Queue::assertPushed(ReconcilePayment::class);
    $job = new ReconcilePayment($attempt->id);
    $job->handle(app(Chapa::class));
    $job->handle(app(Chapa::class));
    Http::assertSentCount(3);
    expect(DB::table('orders')->value('status'))->toBe('cancelled')->and(DB::table('products')->where('id', $this->physical)->value('stock'))->toBe(2);
});

it('grants a fully discounted digital order with no external method and honors a retain-access refund policy', function () {
    config(['commerce.sandbox_enabled' => false, 'commerce.manual_enabled' => false, 'commerce.revoke_refunded_files' => false]);
    DB::table('promotions')->insert(['product_id' => $this->digital, 'name' => 'Free download', 'price_minor' => 0, 'starts_at' => now()->subDay(), 'ends_at' => now()->addDay(), 'active' => true]);
    $this->data['method'] = 'reward';
    $this->data['quoted_total_minor'] = 0;
    $customer = User::factory()->create();
    $ref = app(Checkout::class)->submit([$this->digital => 1], $this->data, $customer->id, null);
    expect(DB::table('orders')->value('status'))->toBe('completed')->and(DB::table('entitlements')->count())->toBe(1);
    $owner = User::factory()->create(['role' => 'owner', 'two_factor_confirmed_at' => now()]);
    $this->actingAs($owner)->withSession(['mfa.user_id' => $owner->id])->post('/owner/orders/'.$ref.'/close', ['action' => 'refund', 'reason' => 'Demo policy adjustment'])->assertRedirect();
    expect(DB::table('entitlements')->value('revoked_at'))->toBeNull();
    $signed = URL::temporarySignedRoute('commerce.download', now()->addMinutes(2), ['order' => $ref, 'entitlement' => DB::table('entitlements')->value('id')]);
    $this->actingAs($customer)->get($signed)->assertDownload('Study notes.txt');
    Storage::disk('local')->delete('private-sample.txt');
    $this->get($signed)->assertStatus(503);
    expect(DB::table('order_events')->where('event', 'download_unavailable')->exists())->toBeTrue();
});
