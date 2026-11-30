<?php

use App\Commerce\CartQuote;
use App\Commerce\Checkout;
use App\Commerce\OrderLifecycle;
use App\Models\User;
use App\Storefront\StoreLanguage;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\URL;
use Laravel\Fortify\Contracts\TwoFactorAuthenticationProvider;

require __DIR__.'/../../../vendor/autoload.php';
$app = require __DIR__.'/../../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
if (! $app->environment('testing') || ! in_array(DB::connection()->getDatabaseName(), ['birrcart_ui_audit', 'birrcart_ui_audit_journey'], true)
    || ! in_array(config('database.connections.pgsql.host'), ['127.0.0.1', 'localhost'], true)) {
    throw new RuntimeException('Use only the dedicated local birrcart_ui_audit PostgreSQL database.');
}
if (isset($argv[1]) && $argv[1] === 'error') {
    $code = (int) ($argv[2] ?? 0);
    $locale = $argv[3] ?? '';
    if (! in_array($code, [403, 404, 419, 429, 500, 503], true) || ! in_array($locale, ['en', 'am'], true)) {
        throw new RuntimeException('Invalid error view.');
    }
    request()->cookies->set(StoreLanguage::COOKIE, $locale);
    request()->headers->set('Accept-Language', $locale);
    echo view('errors.'.$code)->render();
    exit;
}
$accounts = [];
$users = [];
foreach (['owner', 'delivery', 'customer', 'unverified', 'challenge'] as $name) {
    $password = bin2hex(random_bytes(20));
    $user = User::firstOrNew(['email' => $name.'@example.test']);
    $user->forceFill(['name' => ucfirst($name).' Demo', 'password' => $password,
        'role' => in_array($name, ['owner', 'delivery']) ? $name : 'customer', 'email_verified_at' => $name === 'unverified' ? null : now()]);
    $recovery = null;
    if (in_array($name, ['owner', 'challenge'])) {
        $user->forceFill(['two_factor_secret' => encrypt(app(TwoFactorAuthenticationProvider::class)->generateSecretKey()),
            'two_factor_confirmed_at' => now()]);
        $recovery = bin2hex(random_bytes(20));
        $user->two_factor_recovery_codes = encrypt(json_encode([$recovery], JSON_THROW_ON_ERROR));
    }
    $user->save();
    $users[$name] = $user;
    $accounts[$name] = ['email' => $user->email, 'password' => $password, 'recovery' => $recovery];
}
DB::table('program_settings')->update(['spin_enabled' => true, 'rules_approved_at' => now(), 'rewards_approved_at' => now()]);
DB::table('affiliates')->updateOrInsert(['user_id' => $users['customer']->id], ['status' => 'approved', 'code' => 'DEMOREFERRAL',
    'created_at' => now(), 'updated_at' => now()]);
$prod = (int) DB::table('products')->where('slug', 'studio-desk-pack')->value('id');
$zone = (int) DB::table('delivery_zones')->where('name', 'Bole')->value('id');
$cart = [$prod => 1];
$total = app(CartQuote::class)->calculate($cart, $zone, null, null)['cart']['total_minor'];
$orders = [];
foreach (['paid' => 'sandbox', 'pending' => 'sandbox', 'manual' => 'manual', 'guest' => 'sandbox'] as $i => $method) {
    $index = count($orders) + 1;
    $reference = app(Checkout::class)->submit($cart, ['zone_id' => $zone, 'name' => 'Sample Buyer', 'email' => 'buyer@example.test',
        'address' => 'Demo address, Bole', 'phone' => '0911000000', 'method' => $method, 'checkout_token' => '00000000-0000-4000-8000-00000000000'.$index,
        'quoted_total_minor' => $total], $i === 'guest' ? null : $users['customer']->id, null);
    $orders[$i] = $reference;
    $id = DB::table('orders')->where('reference', $reference)->value('id');
    if ($i === 'paid') {
        app(OrderLifecycle::class)->settle($id, 'synthetic-release');
        DB::table('shipments')->where('order_id', $id)->update(['status' => 'ready', 'staff_id' => $users['delivery']->id]);
    }
}
$guestUrl = URL::temporarySignedRoute('commerce.guest', now()->addHour(), ['order' => $orders['guest']]);
// Consumed through a pipe by the local browser harness. Omit credentials and private URLs from evidence.
echo json_encode(['accounts' => $accounts, 'orders' => $orders, 'guestUrl' => $guestUrl], JSON_THROW_ON_ERROR);
