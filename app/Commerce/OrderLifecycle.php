<?php

namespace App\Commerce;

use App\Growth\Programs;
use App\Jobs\PublishOrderUpdate;
use App\Jobs\ReconcilePayment;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class OrderLifecycle
{
    public static function event(int $orderId, string $event, ?int $actor = null, ?string $note = null, bool $public = true): void
    {
        $eventId = DB::table('order_events')->insertGetId(['order_id' => $orderId, 'actor_id' => $actor, 'event' => $event,
            'note' => $note, 'public' => $public, 'created_at' => now()]);
        if ($public) {
            PublishOrderUpdate::dispatch($eventId)->afterCommit();
        }
    }

    public function settle(int $id, string $providerReference, ?int $reviewer = null, ?string $note = null): void
    {
        DB::transaction(function () use ($id, $providerReference, $reviewer, $note) {
            $order = DB::table('orders')->where('id', $id)->lockForUpdate()->firstOrFail();
            if ($order->payment_status === 'verified' || $order->payment_status === 'refunded') {
                return;
            }
            $this->check($order->status === 'pending_payment', __('This order requires a payment investigation.'));
            DB::table('payment_attempts')->where('order_id', $id)->update(['status' => 'verified', 'provider_reference' => $providerReference,
                'issue' => null, 'reviewer_id' => $reviewer, 'reviewed_at' => $reviewer ? now() : null, 'review_note' => $note, 'updated_at' => now()]);
            DB::table('orders')->where('id', $id)->update(['payment_status' => 'verified', 'status' => 'processing',
                'paid_at' => now(), 'updated_at' => now()]);
            foreach (DB::table('order_files')->where('order_id', $id)->get() as $file) {
                DB::table('entitlements')->insert(['order_id' => $id, 'digital_file_id' => $file->digital_file_id, 'granted_at' => now()]);
            }
            self::event($id, 'payment_verified', $reviewer);
            $this->finishIfFulfilled($id);
        }, 3);
    }

    /** Call while holding the order row lock, after modifying any fulfillment component. */
    public function finishIfFulfilled(int $id): void
    {
        $unfinished = DB::table('shipments')->where('order_id', $id)->where('status', '!=', 'delivered')->exists()
            || DB::table('service_orders')->where('order_id', $id)->where('status', '!=', 'completed')->exists();
        if (! $unfinished && DB::table('orders')->where('id', $id)->where('payment_status', 'verified')
            ->where('status', 'processing')->update(['status' => 'completed', 'updated_at' => now()])) {
            self::event($id, 'completed');
            app(Programs::class)->syncCommission($id);
        }
    }

    public function cancel(int $id, int $actor, string $reason, bool $reject = false): void
    {
        DB::transaction(function () use ($id, $actor, $reason, $reject) {
            $order = DB::table('orders')->where('id', $id)->lockForUpdate()->firstOrFail();
            if ($order->status === 'cancelled') {
                return;
            }
            $this->check($order->status === 'pending_payment', __('Only an unpaid order can be cancelled.'));
            $attempt = DB::table('payment_attempts')->where('order_id', $id)->firstOrFail();
            if ($reject) {
                $this->check($attempt->method === 'manual' && filled($attempt->evidence), __('Manual payment evidence is required.'));
            } else {
                $this->check((bool) config('commerce.allow_cancellation'), __('The owner has not activated cancellation.'));
                if ($attempt->method === 'chapa' && ! $attempt->provider_closed_at) {
                    if (! $attempt->cancellation_requested_at) {
                        DB::table('payment_attempts')->where('id', $attempt->id)->update([
                            'cancellation_requested_at' => now(), 'cancellation_actor_id' => $actor,
                            'cancellation_reason' => $reason, 'issue' => 'provider_cancellation_pending', 'updated_at' => now(),
                        ]);
                        self::event($id, 'cancellation_requested', $actor);
                    }
                    ReconcilePayment::dispatch($attempt->id)->afterCommit();

                    return;
                }
            }
            DB::table('orders')->where('id', $id)->update(['status' => 'cancelled', 'payment_status' => $reject ? 'rejected' : 'cancelled', 'updated_at' => now()]);
            DB::table('payment_attempts')->where('order_id', $id)->update(['status' => $reject ? 'rejected' : 'cancelled',
                'reviewer_id' => $actor, 'review_note' => $reason, 'reviewed_at' => now(), 'updated_at' => now()]);
            foreach (DB::table('reserved_stock')->where('order_id', $id)->orderBy('product_id')->get() as $reservation) {
                DB::table('products')->where('id', $reservation->product_id)->increment('stock', $reservation->quantity);
            }
            DB::table('shipments')->where('order_id', $id)->update(['status' => 'cancelled', 'staff_id' => null, 'updated_at' => now()]);
            DB::table('service_orders')->where('order_id', $id)->update(['status' => 'cancelled', 'updated_at' => now()]);
            self::event($id, $reject ? 'payment_rejected' : 'cancelled', $actor, $reason);
            app(Programs::class)->syncCommission($id);
        });
    }

    public function recordRefund(int $id, int $actor, string $evidence): void
    {
        $this->check((bool) config('commerce.allow_refund_recording'), __('The owner has not activated refund recording.'));
        DB::transaction(function () use ($id, $actor, $evidence) {
            $order = DB::table('orders')->where('id', $id)->lockForUpdate()->firstOrFail();
            if ($order->status === 'refunded') {
                return;
            }
            $this->check($order->payment_status === 'verified', __('Confirm the original payment before recording a refund.'));
            DB::table('orders')->where('id', $id)->update(['status' => 'refunded', 'payment_status' => 'refunded', 'updated_at' => now()]);
            DB::table('payment_attempts')->where('order_id', $id)->update(['status' => 'refunded', 'updated_at' => now()]);
            if (config('commerce.revoke_refunded_files')) {
                DB::table('entitlements')->where('order_id', $id)->update(['revoked_at' => now()]);
            }
            DB::table('shipments')->where('order_id', $id)->where('status', '!=', 'delivered')->update(['staff_id' => null, 'status' => 'cancelled', 'updated_at' => now()]);
            DB::table('service_orders')->where('order_id', $id)->where('status', '!=', 'completed')->update(['status' => 'cancelled', 'updated_at' => now()]);
            self::event($id, 'refunded', $actor);
            self::event($id, 'refund_evidence_recorded', $actor, $evidence, false);
            app(Programs::class)->syncCommission($id);
        });
    }

    public function check(bool $condition, string $message): void
    {
        if (! $condition) {
            throw ValidationException::withMessages(['payment' => $message]);
        }
    }
}
