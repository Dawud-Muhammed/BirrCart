<?php

namespace App\Http\Controllers\Commerce;

use App\Commerce\Order;
use App\Commerce\OrderLifecycle;
use App\Jobs\ReconcilePayment;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class OperationsController
{
    public function index(Request $request): Response
    {
        $filters = $request->validate(['q' => ['nullable', 'string', 'max:120'], 'view' => ['nullable', 'string', Rule::in(['all', 'unassigned', 'active', 'failed', 'completed', 'review', 'pending_payment'])]]);
        $view = $filters['view'] ?? 'all';
        $list = DB::table('orders as o')->join('payment_attempts as p', 'p.order_id', '=', 'o.id')->leftJoin('shipments as s', 's.order_id', '=', 'o.id')
            ->when(filled($filters['q'] ?? null), fn ($q) => $q->where(fn ($w) => $w->whereLike('o.reference', '%'.$filters['q'].'%')->orWhereLike('o.name', '%'.$filters['q'].'%')))
            ->when($view === 'unassigned', fn ($q) => $q->whereNotNull('s.id')->whereNull('s.staff_id')->where('o.payment_status', 'verified')->whereNotIn('s.status', ['delivered', 'cancelled']))
            ->when($view === 'active', fn ($q) => $q->whereNotNull('s.staff_id')->whereIn('s.status', ['ready', 'out_for_delivery']))
            ->when($view === 'failed', fn ($q) => $q->where('s.status', 'failed'))
            ->when($view === 'completed', fn ($q) => $q->where('o.status', 'completed'))
            ->when($view === 'review', fn ($q) => $q->where('p.status', 'pending')->where(fn ($w) => $w->where('p.method', 'manual')->orWhereNotNull('p.issue')))
            ->when($view === 'pending_payment', fn ($q) => $q->where('o.status', 'pending_payment'))
            ->orderByDesc('o.id')->paginate(25, ['o.reference', 'o.name', 'o.total_minor', 'o.created_at', 'o.status', 'o.payment_status', 's.status as shipment_status'])->withQueryString();

        return Inertia::render('manage/Orders', ['orders' => $list, 'filters' => $filters]);
    }

    public function show(Order $order): Response
    {
        return Inertia::render('manage/Order', [
            'order' => $order->only(['reference', 'name', 'email', 'phone', 'address', 'zone_name', 'status', 'payment_status', 'subtotal_minor', 'delivery_minor', 'discount_minor', 'total_minor', 'created_at']),
            'items' => DB::table('order_lines')->where('order_id', $order->id)->get(['name', 'quantity', 'total_minor', 'kind']),
            'payment' => DB::table('payment_attempts')->where('order_id', $order->id)->first(['method', 'mode', 'evidence', 'provider_reference', 'reviewed_at', 'reviewer_id', 'review_note', 'last_checked_at', 'issue']),
            'shipment' => DB::table('shipments')->where('order_id', $order->id)->first(['status', 'staff_id', 'reason']),
            'services' => DB::table('service_orders')->where('order_id', $order->id)->get(['id', 'name', 'quantity', 'brief', 'status']),
            'staff' => DB::table('users')->where('role', 'delivery')->orderBy('name')->get(['id', 'name']),
            'history' => DB::table('order_events as e')->leftJoin('users as u', 'e.actor_id', '=', 'u.id')->where('order_id', $order->id)
                ->orderByDesc('e.id')->get(['event', 'note', 'e.created_at', 'u.name as actor']),
            'policies' => ['cancel' => (bool) config('commerce.allow_cancellation'), 'refund' => (bool) config('commerce.allow_refund_recording'),
                'manual' => (bool) config('commerce.manual_enabled')],
        ]);
    }

    public function review(Request $request, Order $order, OrderLifecycle $lifecycle): RedirectResponse
    {
        $input = $request->validate(['decision' => ['required', Rule::in(['approve', 'reject'])], 'note' => ['required', 'string', 'min:3', 'max:500'],
            'reference' => ['required_if:decision,approve', 'nullable', 'string', 'min:3', 'max:160'],
            'amount_minor' => ['required_if:decision,approve', 'nullable', 'integer', 'min:0'],
            'currency' => ['required_if:decision,approve', 'nullable', Rule::in(['ETB'])]]);
        if ($input['decision'] === 'reject') {
            $lifecycle->cancel($order->id, $request->user()->id, $input['note'], true);

            return back();
        }
        DB::transaction(function () use ($input, $order, $request, $lifecycle) {
            $locked = DB::table('orders')->where('id', $order->id)->lockForUpdate()->firstOrFail();
            $attempt = DB::table('payment_attempts')->where('order_id', $order->id)->firstOrFail();
            $ref = mb_strtoupper(trim($input['reference']));
            if ($locked->payment_status === 'verified' && $attempt->provider_reference === $ref) {
                return;
            }
            $manual = $attempt->method === 'manual' && filled($attempt->evidence);
            $unmatched = $attempt->method === 'chapa' && $attempt->issue === 'transaction_mismatch' && config('commerce.manual_enabled');
            $lifecycle->check($manual || $unmatched, __('This payment needs eligible evidence before manual review.'));
            $lifecycle->check((int) $input['amount_minor'] === (int) $locked->total_minor, __('The settled amount must match the order.'));
            DB::select('select pg_advisory_xact_lock(hashtextextended(?, 1))', [$ref]);
            $duplicate = DB::table('payment_attempts')->where('method', $attempt->method)->where('mode', $attempt->mode)
                ->where('provider_reference', $ref)->where('id', '!=', $attempt->id)->exists();
            $lifecycle->check(! $duplicate, __('This payment reference already belongs to another order.'));
            $lifecycle->settle($order->id, $ref, $request->user()->id, $input['note']);
        });

        return back();
    }

    public function reconcile(Order $order): RedirectResponse
    {
        $attempt = DB::table('payment_attempts')->where('order_id', $order->id)->where('method', 'chapa')->where('status', 'pending')->firstOrFail();
        ReconcilePayment::dispatch($attempt->id)->afterCommit();

        return back();
    }

    public function close(Request $request, Order $order, OrderLifecycle $lifecycle): RedirectResponse
    {
        $input = $request->validate(['action' => ['required', Rule::in(['cancel', 'refund'])], 'reason' => ['required', 'string', 'min:3', 'max:500']]);
        if ($input['action'] === 'cancel') {
            $lifecycle->cancel($order->id, $request->user()->id, $input['reason']);
        } else {
            $lifecycle->recordRefund($order->id, $request->user()->id, $input['reason']);
        }

        return back();
    }

    public function assign(Request $request, Order $order, OrderLifecycle $lifecycle): RedirectResponse
    {
        $input = $request->validate(['staff_id' => ['nullable', 'integer', Rule::exists('users', 'id')->where('role', 'delivery')]]);
        DB::transaction(function () use ($order, $input, $lifecycle, $request) {
            $locked = DB::table('orders')->where('id', $order->id)->lockForUpdate()->firstOrFail();
            $shipment = DB::table('shipments')->where('order_id', $order->id)->lockForUpdate()->firstOrFail();
            $lifecycle->check($locked->payment_status === 'verified' && $shipment->status !== 'delivered', __('This shipment cannot be reassigned.'));
            $staff = $input['staff_id'] ?? null;
            if ((int) $staff === (int) $shipment->staff_id) {
                return;
            }
            DB::table('shipments')->where('id', $shipment->id)->update(['staff_id' => $staff, 'status' => $staff ? 'ready' : 'pending', 'reason' => null, 'updated_at' => now()]);
            OrderLifecycle::event($order->id, $staff ? 'ready_for_delivery' : 'awaiting_assignment', $request->user()->id);
            OrderLifecycle::event($order->id, 'assignment_changed', $request->user()->id, sprintf('%s → %s', $shipment->staff_id ?? '—', $staff ?? '—'), false);
        });

        return back();
    }

    public function delivery(Request $request): Response
    {
        return Inertia::render('manage/Delivery', ['assignments' => DB::table('shipments as s')->join('orders as o', 's.order_id', '=', 'o.id')
            ->where('s.staff_id', $request->user()->id)->where('o.payment_status', 'verified')->whereIn('s.status', ['ready', 'out_for_delivery', 'failed'])
            ->orderBy('s.updated_at')->get(['o.reference', 'o.name', 'o.phone', 'o.address', 'o.zone_name', 's.status', 's.reason'])]);
    }

    public function progress(Request $request, Order $order, OrderLifecycle $lifecycle): RedirectResponse
    {
        $input = $request->validate(['status' => ['required', Rule::in(['out_for_delivery', 'delivered', 'failed'])],
            'reason' => ['required_if:status,failed', 'nullable', 'string', 'max:300']]);
        DB::transaction(function () use ($request, $order, $input, $lifecycle) {
            $locked = DB::table('orders')->where('id', $order->id)->lockForUpdate()->firstOrFail();
            $shipment = DB::table('shipments')->where('order_id', $order->id)->where('staff_id', $request->user()->id)->lockForUpdate()->firstOrFail();
            abort_unless($locked->payment_status === 'verified', 404);
            if ($shipment->status === $input['status']) {
                return;
            }
            $allowed = match ($shipment->status) {
                'ready', 'failed' => ['out_for_delivery'],
                'out_for_delivery' => ['delivered', 'failed'],
                default => [],
            };
            $lifecycle->check(in_array($input['status'], $allowed, true), __('Refresh the assignment to see the current delivery step.'));
            DB::table('shipments')->where('id', $shipment->id)->update(['status' => $input['status'],
                'reason' => $input['status'] === 'failed' ? $input['reason'] : null, 'updated_at' => now()]);
            OrderLifecycle::event($order->id, $input['status'], $request->user()->id, $input['reason'] ?? null);
            $lifecycle->finishIfFulfilled($order->id);
        });

        return back();
    }

    public function service(Request $request, Order $order, int $service, OrderLifecycle $lifecycle): RedirectResponse
    {
        $input = $request->validate(['status' => ['required', Rule::in(['processing', 'completed'])]]);
        DB::transaction(function () use ($request, $order, $service, $lifecycle, $input) {
            $locked = DB::table('orders')->where('id', $order->id)->lockForUpdate()->firstOrFail();
            abort_unless($locked->payment_status === 'verified', 409);
            $record = DB::table('service_orders')->where('order_id', $order->id)->where('id', $service)->lockForUpdate()->firstOrFail();
            if ($record->status === $input['status']) {
                return;
            }
            $lifecycle->check(($record->status === 'pending' && $input['status'] === 'processing')
                || ($record->status === 'processing' && $input['status'] === 'completed'), __('Refresh this service to see its next step.'));
            DB::table('service_orders')->where('id', $service)->update(['status' => $input['status'], 'updated_at' => now()]);
            OrderLifecycle::event($order->id, 'service_'.$input['status'], $request->user()->id, $record->name);
            $lifecycle->finishIfFulfilled($order->id);
        });

        return back();
    }
}
