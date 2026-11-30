<?php

namespace App\Growth;

use Illuminate\Support\Facades\DB;

final class Reports
{
    /** @return array<string, mixed> */
    public function snapshot(): array
    {
        $paid = DB::table('orders')->whereNotNull('paid_at');
        $lines = DB::table('order_lines as l')->join('orders as o', 'o.id', '=', 'l.order_id')->whereNotNull('o.paid_at');
        $groups = [];
        foreach (['By product' => 'name', 'By category' => 'category', 'By product type' => 'kind'] as $label => $column) {
            $groups[$label] = (clone $lines)->selectRaw("l.{$column} as label, sum(l.quantity) as quantity, sum(l.total_minor) as minor")
                ->groupBy("l.{$column}")->orderByDesc('minor')->orderBy('label')->get();
        }
        $groups['Best-selling bundles'] = (clone $lines)->where('l.kind', 'bundle')
            ->selectRaw('l.name as label, sum(l.quantity) as quantity, sum(l.total_minor) as minor')
            ->groupBy('l.product_id', 'l.name')->orderByDesc('quantity')->get();
        $groups['Promotion performance'] = (clone $lines)->join('promotions as p', 'p.id', '=', 'l.promotion_id')
            ->selectRaw('p.name as label, sum(l.quantity) as quantity, sum(l.total_minor) as minor')
            ->groupBy('p.id', 'p.name')->orderByDesc('minor')->get();
        $groups['Affiliate-generated sales'] = (clone $paid)->join('referrals as r', 'r.order_id', '=', 'orders.id')
            ->join('affiliates as a', 'a.id', '=', 'r.affiliate_id')
            ->selectRaw('a.code as label, count(*) as quantity, sum(orders.total_minor - orders.delivery_minor) as minor')
            ->groupBy('a.code')->orderByDesc('minor')->get();

        return [
            'orders' => DB::table('orders')->count(), 'completed' => DB::table('orders')->where('status', 'completed')->count(),
            'grossMinor' => (int) (clone $paid)->sum(DB::raw('total_minor - delivery_minor')),
            'refundMinor' => (int) (clone $paid)->where('payment_status', 'refunded')->sum(DB::raw('total_minor - delivery_minor')),
            'deliveryMinor' => (int) (clone $paid)->sum('delivery_minor'),
            'refundedDeliveryMinor' => (int) (clone $paid)->where('payment_status', 'refunded')->sum('delivery_minor'),
            'services' => DB::table('service_orders')->count(), 'unassigned' => DB::table('shipments as s')->join('orders as o', 'o.id', '=', 's.order_id')->whereNull('s.staff_id')
                ->where('o.payment_status', 'verified')->whereNotIn('s.status', ['delivered', 'cancelled'])->count(),
            'active' => DB::table('shipments')->whereNotNull('staff_id')->whereIn('status', ['pending', 'ready', 'out_for_delivery'])->count(),
            'failed' => DB::table('shipments')->where('status', 'failed')->count(),
            'delivered' => DB::table('shipments')->where('status', 'delivered')->count(),
            'groups' => $groups,
        ];
    }
}
