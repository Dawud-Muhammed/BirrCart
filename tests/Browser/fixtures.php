<?php

use App\Models\User;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
use Laravel\Fortify\Contracts\TwoFactorAuthenticationProvider;

require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

if (! $app->environment('testing') || DB::connection()->getDatabaseName() !== 'birrcart_browser') {
    throw new RuntimeException('Browser fixtures require APP_ENV=testing and the dedicated birrcart_browser database.');
}

$accounts = [];
foreach (['owner', 'delivery', 'customer'] as $role) {
    $password = bin2hex(random_bytes(20));
    $account = User::firstOrNew(['email' => $role.'@example.test']);
    $account->forceFill(['name' => ucfirst($role).' Demo', 'password' => $password, 'role' => $role, 'email_verified_at' => now()]);
    $recovery = null;
    if ($role === 'owner') {
        $recovery = bin2hex(random_bytes(16));
        $account->two_factor_secret = encrypt(app(TwoFactorAuthenticationProvider::class)->generateSecretKey());
        $account->two_factor_recovery_codes = encrypt(json_encode([$recovery], JSON_THROW_ON_ERROR));
        $account->two_factor_confirmed_at = now();
    }
    $account->save();
    $accounts[$role] = ['email' => $account->email, 'password' => $password, 'recovery' => $recovery];
}
// Consumed by the browser process over a pipe. Never log or commit these values.
echo json_encode($accounts, JSON_THROW_ON_ERROR);
