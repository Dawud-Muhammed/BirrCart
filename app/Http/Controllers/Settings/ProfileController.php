<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileDeleteRequest;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('settings/profile', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
        ]);
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $request->user()->fill($request->validated());

        if ($request->user()->isDirty('email')) {
            $request->user()->email_verified_at = null;
        }

        $request->user()->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Profile updated.')]);

        return to_route('profile.edit');
    }

    /**
     * Delete the user's profile.
     */
    public function destroy(ProfileDeleteRequest $request): RedirectResponse
    {
        $user = $request->user();

        abort_if($user->role === 'owner', 403, __('Transfer store ownership before closing this account.'));
        DB::transaction(function () use ($user) {
            $user->forceFill([
                'name' => 'Closed account', 'email' => 'closed-'.Str::uuid().'@invalid.example',
                'password' => Str::random(80), 'remember_token' => null,
                'role' => 'customer', 'two_factor_secret' => null, 'two_factor_recovery_codes' => null,
                'two_factor_confirmed_at' => null, 'email_verified_at' => null,
            ])->save();
            $user->passkeys()->delete();
            DB::table('sessions')->where('user_id', $user->id)->delete();
            DB::table('affiliates')->where('user_id', $user->id)->update(['status' => 'suspended']);
            DB::table('shipments')->where('staff_id', $user->id)->whereNotIn('status', ['delivered', 'cancelled'])
                ->update(['staff_id' => null, 'status' => 'ready', 'updated_at' => now()]);
            $user->delete();
        });
        Auth::logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}
