<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

final class OperationsReport
{
    public function __invoke(): Response
    {
        $since = now()->subDays(30);
        $started = DB::table('checkout_visits')->where('started_at', '>=', $since);
        $orders = DB::table('orders')->where('created_at', '>=', $since);

        return Inertia::render('operations', [
            'metrics' => [
                'started' => (clone $started)->count(),
                'placed' => (clone $started)->join('orders', 'orders.checkout_token', '=', 'checkout_visits.checkout_token')->count(),
                'verified' => (clone $orders)->whereNotNull('paid_at')->count(),
                'delay' => (clone $orders)->whereNotNull('paid_at')->selectRaw('round(avg(extract(epoch from (paid_at - created_at)))) as seconds')->value('seconds'),
                'downloadFailures' => DB::table('order_events')->where('created_at', '>=', $since)->where('event', 'download_unavailable')->count(),
                'delivered' => DB::table('shipments')->where('updated_at', '>=', $since)->where('status', 'delivered')->count(),
                'failedJobs' => DB::table('failed_jobs')->count(),
            ],
        ]);
    }
}
