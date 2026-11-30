<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

final class AccountController
{
    public function __invoke(Request $request): Response
    {
        return Inertia::render('dashboard', [
            'hasAffiliateAccount' => DB::table('affiliates')->where('user_id', $request->user()->id)->exists(),
            'updates' => DB::table('order_updates as u')->join('order_events as e', 'e.id', '=', 'u.event_id')
                ->join('orders as o', 'o.id', '=', 'e.order_id')->where('o.user_id', $request->user()?->id)
                ->where('e.public', true)->latest('e.id')->limit(6)->get(['o.reference', 'e.event', 'e.created_at']),
            'orders' => DB::table('orders')->where('user_id', $request->user()?->id)
                ->latest('id')->simplePaginate(20, [
                    'reference', 'status', 'payment_status', 'total_minor', 'created_at',
                ])->withQueryString(),
        ]);
    }
}
