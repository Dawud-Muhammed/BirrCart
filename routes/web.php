<?php

use Illuminate\Support\Facades\Route;

Route::redirect('/', '/login')->name('home');
Route::middleware('auth')->group(function (): void {
    Route::inertia('account', 'dashboard')->name('dashboard');
    Route::redirect('dashboard', '/account');
});

require __DIR__.'/settings.php';
