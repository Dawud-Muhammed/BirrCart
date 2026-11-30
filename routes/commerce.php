<?php

use App\Http\Controllers\Commerce\CartController;
use App\Http\Controllers\Commerce\OperationsController;
use App\Http\Controllers\Commerce\OrderController;
use Illuminate\Support\Facades\Route;

Route::get('/cart', [CartController::class, 'cart'])->name('commerce.cart');
Route::get('/checkout', [CartController::class, 'checkout'])->name('commerce.checkout');
Route::middleware('throttle:90,1')->group(function () {
    Route::post('/cart/items', [CartController::class, 'add'])->block()->name('commerce.add');
    Route::patch('/cart/items/{product}', [CartController::class, 'change'])->whereNumber('product')->block()->name('commerce.change');
    Route::delete('/cart/items/{product}', [CartController::class, 'remove'])->whereNumber('product')->block()->name('commerce.remove');
    Route::post('/checkout/quote', [CartController::class, 'quote'])->name('commerce.quote');
});
Route::post('/checkout', [CartController::class, 'submit'])->middleware('throttle:12,1')->block()->name('commerce.submit');
Route::get('/orders/{order}', [OrderController::class, 'show'])->name('commerce.order');
Route::get('/orders/{order}/guest-access', [OrderController::class, 'guest'])->middleware(['signed', 'throttle:20,1'])->name('commerce.guest');
Route::get('/orders/{order}/downloads/{entitlement}', [OrderController::class, 'download'])->middleware(['signed', 'throttle:40,1'])->name('commerce.download');
Route::middleware('throttle:20,1')->group(function () {
    Route::post('/orders/{order}/sandbox-pay', [OrderController::class, 'sandbox'])->name('commerce.sandbox');
    Route::post('/orders/{order}/pay', [OrderController::class, 'pay'])->name('commerce.pay');
    Route::post('/orders/{order}/evidence', [OrderController::class, 'evidence'])->name('commerce.evidence');
});
Route::get('/payments/chapa/{reference}/callback', [OrderController::class, 'callback'])->middleware('throttle:100,1')->name('commerce.callback');
Route::middleware(['auth', 'role:owner'])->prefix('owner/orders')->group(function () {
    Route::get('/', [OperationsController::class, 'index'])->name('commerce.owner.orders');
    Route::get('/{order}', [OperationsController::class, 'show'])->name('commerce.owner.order');
    Route::post('/{order}/review', [OperationsController::class, 'review'])->name('commerce.owner.review');
    Route::post('/{order}/reconcile', [OperationsController::class, 'reconcile'])->middleware('throttle:15,1')->name('commerce.owner.reconcile');
    Route::post('/{order}/close', [OperationsController::class, 'close'])->name('commerce.owner.close');
    Route::post('/{order}/assignment', [OperationsController::class, 'assign'])->name('commerce.owner.assign');
    Route::post('/{order}/services/{service}', [OperationsController::class, 'service'])->whereNumber('service')->name('commerce.owner.service');
});
Route::middleware(['auth', 'role:delivery'])->group(function () {
    Route::get('/delivery', [OperationsController::class, 'delivery'])->name('commerce.delivery');
    Route::post('/delivery/{order}', [OperationsController::class, 'progress'])->name('commerce.progress');
});
