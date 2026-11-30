<?php

use App\Models\User;
use Illuminate\Support\Facades\Route;

beforeEach(function () {
    Route::middleware(['web', 'auth', 'role:owner'])->get('/test-owner', fn () => response('ok'));
});

it('requires an owner account and confirmed second factor in this session', function () {
    $owner = User::factory()->create(['role' => 'owner']);
    $this->actingAs($owner)->get('/test-owner')->assertRedirect(route('security.edit'));
    $owner->forceFill(['two_factor_confirmed_at' => now()])->save();
    $this->actingAs($owner)->get('/test-owner')->assertRedirect(route('login'));
    $this->actingAs($owner)->withSession(['mfa.user_id' => $owner->id])->get('/test-owner')->assertOk();
    $this->actingAs(User::factory()->create())->get('/test-owner')->assertForbidden();
});
