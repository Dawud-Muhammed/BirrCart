<?php

use App\Http\Controllers\Storefront\StoreController;
use Illuminate\Support\Facades\Route;

Route::controller(StoreController::class)->group(function (): void {
    Route::get('/', 'home')->name('home');
    foreach (['shop', 'digital-products', 'services', 'search'] as $path) {
        Route::get('/'.$path, 'browse')->name('store.'.$path);
    }
    Route::get('/products/{slug}', 'product')->name('store.product');
    foreach (['about', 'contact', 'privacy', 'support'] as $path) {
        Route::get('/'.$path, 'info')->name('store.'.$path);
    }
    Route::post('/language/{lang}', 'language')->whereIn('lang', ['en', 'am'])->name('store.language');
    Route::get('/sitemap.xml', 'sitemap')->name('store.sitemap');
});
