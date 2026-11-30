<?php

use Illuminate\Support\Facades\Route;

require __DIR__.'/store.php';
Route::middleware('auth')->group(function (): void {
    Route::inertia('account', 'dashboard')->name('dashboard');
    Route::redirect('dashboard', '/account');
});

require __DIR__.'/settings.php';
