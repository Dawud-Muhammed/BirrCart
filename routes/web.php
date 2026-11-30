<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\OperationsReport;
use Illuminate\Support\Facades\Route;

require __DIR__.'/store.php';
require __DIR__.'/commerce.php';
require __DIR__.'/management.php';
require __DIR__.'/settings.php';

Route::middleware('auth')->group(function (): void {
    Route::get('account', AccountController::class)->name('dashboard');
    Route::redirect('dashboard', '/account');
});

Route::get('robots.txt', function () {
    $rules = config('store.indexable')
        ? "User-agent: *\nDisallow: /account\nDisallow: /settings\nDisallow: /orders\nDisallow: /owner\nDisallow: /delivery\nDisallow: /checkout\nDisallow: /cart\nDisallow: /search\nSitemap: ".url('/sitemap.xml')."\n"
        : "User-agent: *\nDisallow: /\n";

    return response($rules, 200, ['Content-Type' => 'text/plain; charset=utf-8']);
});

Route::get('owner/operations', OperationsReport::class)->middleware(['auth', 'role:owner']);
