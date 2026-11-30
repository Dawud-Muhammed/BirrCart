<?php

namespace App\Http\Controllers\Management;

use App\Growth\Programs;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

final class ProgramController
{
    public function affiliate(Request $request, Programs $programs): Response
    {
        $settings = $programs->settings();
        $affiliate = $request->user() ? DB::table('affiliates')->where('user_id', $request->user()->id)->first(['id', 'code', 'status']) : null;
        $entries = $affiliate ? DB::table('referrals as r')
            ->join('orders as o', 'o.id', '=', 'r.order_id')
            ->join('commissions as c', 'c.referral_id', '=', 'r.id')
            ->leftJoin('commission_adjustments as a', 'a.commission_id', '=', 'c.id')
            ->where('r.affiliate_id', $affiliate->id)->orderByDesc('c.id')
            ->paginate(20, ['c.id', 'c.amount_minor', 'c.status', 'c.payable_at', 'c.created_at', 'a.amount_minor as adjustment_minor']) : null;

        return Inertia::render('manage/affiliate', [
            'canonical' => $request->url(),
            'program' => [
                'enabled' => (bool) $settings->affiliate_enabled, 'rate' => (int) $settings->commission_bps,
                'days' => (int) $settings->referral_days, 'payoutDays' => (int) $settings->payout_days,
                'eligible' => json_decode($settings->eligible_kinds, true),
            ],
            'affiliate' => $affiliate, 'entries' => $entries,
            'referralUrl' => $affiliate?->status === 'approved' ? url('/r/'.$affiliate->code) : null,
        ]);
    }

    public function apply(Request $request, Programs $programs): RedirectResponse
    {
        abort_unless($programs->settings()->affiliate_enabled, 404);
        $request->validate(['accept' => 'accepted']);
        DB::table('affiliates')->insertOrIgnore([
            'user_id' => $request->user()->id, 'code' => Str::upper(Str::random(12)),
            'status' => 'pending', 'created_at' => now(), 'updated_at' => now(),
        ]);

        return to_route('program.affiliate');
    }

    public function refer(string $code, Programs $programs): RedirectResponse
    {
        $settings = $programs->settings();
        $code = Str::upper($code);
        if (! $settings->affiliate_enabled || ! DB::table('affiliates')->where('code', $code)->where('status', 'approved')->exists()) {
            return redirect('/');
        }
        $expiry = now()->addDays($settings->referral_days)->timestamp;

        return redirect('/')->cookie('birrcart_ref', $code.':'.$expiry, $settings->referral_days * 1440, '/', null, config('session.secure'), true, false, 'lax');
    }

    public function spin(Request $request, Programs $programs): Response
    {
        abort_unless($programs->spinEnabled(), 404);
        $settings = $programs->settings();

        return Inertia::render('manage/spin', [
            'canonical' => $request->url(),
            'verifiedOnly' => (bool) $settings->verified_only, 'minimumAge' => (int) $settings->minimum_account_days,
            'dailyLimit' => (int) $settings->daily_limit, 'lifetimeLimit' => (int) $settings->lifetime_limit,
            'prizes' => DB::table('prizes')->where('active', true)->orderBy('id')->get(['id', 'name', 'name_am', 'weight', 'valid_days', 'kind']),
            'results' => $request->user() ? DB::table('spins')->where('user_id', $request->user()->id)->orderByDesc('id')
                ->paginate(12, ['id', 'label', 'label_am', 'code', 'expires_at', 'redeemed_at', 'created_at']) : null,
        ]);
    }

    public function draw(Request $request, Programs $programs): RedirectResponse
    {
        $programs->spin((int) $request->user()->id);

        return to_route('program.spin');
    }
}
