<?php

namespace App\Growth;

use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use stdClass;

final class Programs
{
    public function settings(): stdClass
    {
        return DB::table('program_settings')->where('id', 1)->firstOrFail();
    }

    public function spinEnabled(): bool
    {
        return DB::table('program_settings')->where('id', 1)->where('spin_enabled', true)
            ->whereNotNull('rules_approved_at')->whereNotNull('rewards_approved_at')->exists();
    }

    public function activeReferral(Request $request): ?int
    {
        $cookie = $request->cookie('birrcart_ref');
        if (! is_string($cookie) || ! preg_match('/^([A-Z0-9]{12}):([0-9]{1,12})$/D', $cookie, $parts)
            || (int) $parts[2] <= now()->timestamp || ! $this->settings()->affiliate_enabled) {
            return null;
        }
        $id = DB::table('affiliates')->where('code', $parts[1])->where('status', 'approved')
            ->when($request->user(), fn ($q, $user) => $q->where('user_id', '!=', $user->id))->value('id');

        return $id === null ? null : (int) $id;
    }

    /** Called after checkout stores immutable order lines, within that transaction. */
    public function attribute(int $orderId, ?int $affiliateId): void
    {
        if ($affiliateId === null) {
            return;
        }
        $settings = $this->settings();
        $order = DB::table('orders')->where('id', $orderId)->firstOrFail();
        $affiliate = DB::table('affiliates')->where('id', $affiliateId)->where('status', 'approved')->first();
        if (! $settings->affiliate_enabled || ! $affiliate || (int) $order->user_id === (int) $affiliate->user_id) {
            return;
        }
        // Guest checkout also excludes an affiliate's own registered email.
        $self = DB::table('users')->where('id', $affiliate->user_id)->whereRaw('lower(email) = lower(?)', [$order->email])->exists();
        if ($self || ! $order->subtotal_minor) {
            return;
        }
        $eligible = DB::table('order_lines')->where('order_id', $orderId)
            ->whereIn('kind', json_decode($settings->eligible_kinds, true, flags: JSON_THROW_ON_ERROR))
            ->selectRaw('floor(CAST(COALESCE(sum(total_minor),0) AS numeric) * ? / ?) as eligible', [
                max(0, $order->subtotal_minor - $order->discount_minor), $order->subtotal_minor,
            ])->value('eligible');
        if ($eligible <= 0 || $settings->commission_bps <= 0) {
            return;
        }
        DB::table('referrals')->insertOrIgnore([
            'order_id' => $orderId, 'affiliate_id' => $affiliateId, 'rate_bps' => $settings->commission_bps,
            'eligible_minor' => $eligible, 'payout_days' => $settings->payout_days, 'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    /** Replaying a terminal order event produces the same financial entries. */
    public function syncCommission(int $orderId): void
    {
        DB::transaction(function () use ($orderId) {
            $order = DB::table('orders')->where('id', $orderId)->lockForUpdate()->firstOrFail();
            $ref = DB::table('referrals')->where('order_id', $orderId)->first();
            if (! $ref) {
                return;
            }
            $query = DB::table('commissions')->where('referral_id', $ref->id);
            $entry = (clone $query)->lockForUpdate()->first();
            if (in_array($order->status, ['refunded', 'cancelled'], true) || $order->payment_status === 'refunded') {
                if ($entry && $entry->status === 'paid') {
                    DB::table('commission_adjustments')->insertOrIgnore([
                        'commission_id' => $entry->id, 'amount_minor' => -$entry->amount_minor, 'reason' => $order->status,
                        'created_at' => now(), 'updated_at' => now(),
                    ]);
                } elseif ($entry && $entry->status !== 'rejected') {
                    $query->update(['status' => 'rejected', 'updated_at' => now()]);
                }

                return;
            }
            if (! $entry && $order->status === 'completed' && $order->payment_status === 'verified') {
                $amount = intdiv($ref->eligible_minor, 10000) * $ref->rate_bps
                    + intdiv(($ref->eligible_minor % 10000) * $ref->rate_bps, 10000);
                if ($amount > 0) {
                    DB::table('commissions')->insert([
                        'referral_id' => $ref->id, 'amount_minor' => $amount, 'status' => 'pending',
                        'payable_at' => now()->addDays($ref->payout_days), 'created_at' => now(), 'updated_at' => now(),
                    ]);
                }
            }
        }, 3);
    }

    public function decideCommission(int $id, string $decision, ?string $reference, int $actor): void
    {
        DB::transaction(function () use ($id, $decision, $reference, $actor) {
            $orderId = DB::table('referrals')->join('commissions', 'commissions.referral_id', '=', 'referrals.id')
                ->where('commissions.id', $id)->value('referrals.order_id');
            abort_if($orderId === null, 404);
            // Match the checkout service's order → commission lock order.
            $order = DB::table('orders')->where('id', $orderId)->lockForUpdate()->firstOrFail();
            $entry = DB::table('commissions')->where('id', $id)->lockForUpdate()->firstOrFail();
            if ($entry->status === $decision && ($decision !== 'paid' || $entry->payout_reference === $reference)) {
                return;
            }
            $allowed = match ($entry->status) {
                'pending' => ['approved', 'rejected'],
                'approved' => ['paid', 'rejected'],
                default => [],
            };
            if (! in_array($decision, $allowed, true) || $order->status !== 'completed' || $order->payment_status !== 'verified') {
                throw ValidationException::withMessages(['decision' => __('This commission cannot be changed from its current state.')]);
            }
            $changes = ['status' => $decision, 'updated_at' => now()];
            if ($decision === 'paid') {
                if (CarbonImmutable::parse($entry->payable_at)->isFuture() || ! $reference) {
                    throw ValidationException::withMessages(['reference' => __('Check the payout date and enter a transfer reference.')]);
                }
                $changes += ['payout_reference' => $reference, 'paid_at' => now()];
            }
            DB::table('commissions')->where('id', $id)->update($changes);
            History::record('commission', $id, $decision, ['previous_status' => $entry->status], $actor);
        }, 3);
    }

    public function spin(int $userId): void
    {
        DB::transaction(function () use ($userId) {
            $settings = DB::table('program_settings')->where('id', 1)->sharedLock()->firstOrFail();
            abort_unless($settings->spin_enabled && $settings->rewards_approved_at && $settings->rules_approved_at, 404);
            $user = DB::table('users')->where('id', $userId)->whereNull('deleted_at')->lockForUpdate()->firstOrFail();
            if ($settings->verified_only && ! $user->email_verified_at) {
                throw ValidationException::withMessages(['spin' => __('Verify your email address before spinning.')]);
            }
            if (CarbonImmutable::parse($user->created_at)->addDays($settings->minimum_account_days)->isFuture()) {
                throw ValidationException::withMessages(['spin' => __('Your account has not yet reached the minimum age for a spin.')]);
            }
            $previous = DB::table('spins')->where('user_id', $userId);
            $today = CarbonImmutable::now('Africa/Addis_Ababa')->startOfDay()->utc();
            if ((clone $previous)->count() >= $settings->lifetime_limit || (clone $previous)->where('created_at', '>=', $today)->count() >= $settings->daily_limit) {
                throw ValidationException::withMessages(['spin' => __('You have reached your spin limit.')]);
            }
            $prizes = DB::table('prizes')->where('active', true)->orderBy('id')->get();
            abort_unless($prizes->sum('weight') === 10000, 503);
            $draw = random_int(1, 10000);
            foreach ($prizes as $prize) {
                $draw -= $prize->weight;
                if ($draw <= 0) {
                    $won = $prize->kind !== 'none';
                    DB::table('spins')->insert([
                        'user_id' => $userId, 'prize_id' => $prize->id, 'label' => $prize->name, 'label_am' => $prize->name_am,
                        'kind' => $prize->kind, 'value_minor' => $prize->value_minor, 'product_id' => $prize->product_id,
                        'code' => $won ? 'BC-'.strtoupper(bin2hex(random_bytes(12))) : null,
                        'expires_at' => $won ? now()->addDays($prize->valid_days) : null,
                        'created_at' => now(), 'updated_at' => now(),
                    ]);

                    return;
                }
            }
        }, 3);
    }

    /** @param array<int,array<string,mixed>> $items */
    public function quoteReward(?string $code, ?int $userId, int $eligibleMinor, array $items = []): int
    {
        return $this->applyReward($code, $userId, null, $eligibleMinor, $items);
    }

    /** @param array<int,array<string,mixed>> $items */
    public function redeemReward(?string $code, ?int $userId, int $orderId, int $eligibleMinor, array $items = []): int
    {
        return DB::transaction(fn () => $this->applyReward($code, $userId, $orderId, $eligibleMinor, $items), 3);
    }

    /** @param array<int,array<string,mixed>> $items */
    private function applyReward(?string $code, ?int $userId, ?int $orderId, int $eligibleMinor, array $items): int
    {
        if (trim((string) $code) === '') {
            return 0;
        }
        $query = DB::table('spins')->where('code', Str::upper(trim((string) $code)))->where('user_id', $userId);
        $spin = ($orderId === null ? $query : $query->lockForUpdate())->first();
        $sameOrder = $spin && $orderId !== null && (int) $spin->order_id === $orderId;
        if (! $spin || (! $sameOrder && ($spin->order_id !== null || CarbonImmutable::parse($spin->expires_at)->isPast()))) {
            throw ValidationException::withMessages(['reward_code' => __('This reward is unavailable for this order.')]);
        }
        $discount = min($eligibleMinor, $spin->value_minor);
        if ($spin->kind === 'product_offer') {
            $line = collect($items)->first(fn ($item) => (int) $item['product_id'] === (int) $spin->product_id);
            $discount = min($discount, (int) ($line['unit_minor'] ?? 0));
        }
        if ($discount <= 0) {
            throw ValidationException::withMessages(['reward_code' => __('Add an eligible item before using this reward.')]);
        }
        if ($orderId !== null && ! $sameOrder) {
            $query->update(['order_id' => $orderId, 'redeemed_at' => now(), 'updated_at' => now()]);
        }

        return $discount;
    }
}
