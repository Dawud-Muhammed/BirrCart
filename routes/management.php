<?php

use App\Http\Controllers\Management\MerchantController;
use App\Http\Controllers\Management\ProgramController;
use App\Http\Controllers\Management\SalesExport;
use Illuminate\Support\Facades\Route;

Route::get('/affiliate-program', [ProgramController::class, 'affiliate'])->name('program.affiliate');
Route::get('/r/{code}', [ProgramController::class, 'refer'])->whereAlphaNumeric('code')->middleware('throttle:60,1')->name('program.refer');
Route::post('/affiliate-program/apply', [ProgramController::class, 'apply'])->middleware(['auth', 'throttle:5,1'])->name('program.apply');
Route::get('/spin-and-win', [ProgramController::class, 'spin'])->name('program.spin');
Route::post('/spin-and-win', [ProgramController::class, 'draw'])->middleware(['auth', 'throttle:4,1'])->name('program.draw');

Route::middleware(['auth', 'role:owner'])->prefix('owner')->group(function () {
    Route::get('/', [MerchantController::class, 'index'])->name('merchant.home');
    Route::get('/reports/export', SalesExport::class)->middleware('throttle:10,1')->name('merchant.export');
    Route::get('/manage/{section}', [MerchantController::class, 'section'])->name('merchant.section');
    Route::post('/manage/{section}', [MerchantController::class, 'save'])->middleware('throttle:60,1')->name('merchant.save');
});
