<?php

use App\Commerce\ReconcileDue;
use App\Jobs\PublishOrderUpdate;
use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schedule;

Schedule::call(fn () => app(ReconcileDue::class)())->name('commerce:reconcile')->everyFiveMinutes()->withoutOverlapping();

Artisan::command('store:grant-owner {email}', function () {
    $user = User::where('email', $this->argument('email'))->firstOrFail();
    if (! $user->hasVerifiedEmail()) {
        $this->error('Verify account ownership using the verification email first.');

        return 1;
    }
    $user->forceFill(['role' => 'owner'])->save();
    $this->info('Owner access granted. Sign in and confirm an authenticator in account security.');

    return 0;
})->purpose('Grant owner access to an existing verified account');

// Repair a missed after-commit dispatch without duplicating an existing inbox entry.
Schedule::call(function () {
    DB::table('order_events as e')->join('orders as o', 'e.order_id', '=', 'o.id')
        ->leftJoin('order_updates as u', 'e.id', '=', 'u.event_id')->whereNull('u.event_id')->whereNotNull('o.user_id')
        ->where('e.public', true)->orderBy('e.id')->limit(500)->pluck('e.id')
        ->each(fn ($id) => PublishOrderUpdate::dispatch((int) $id));
})->name('accounts:repair-updates')->everyFiveMinutes()->withoutOverlapping();
Schedule::call(fn () => DB::table('checkout_visits')->where('started_at', '<', now()->subDays(35))->delete())
    ->name('analytics:expire-checkouts')->daily();
