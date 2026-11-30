<?php

namespace App\Commerce;

use App\Growth\Programs;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class Checkout
{
    public function __construct(private CartQuote $quotes, private Programs $programs) {}

    /**
     * @param  array<int,int>  $cart
     * @param  array<string,mixed>  $input
     */
    public function submit(array $cart, array $input, ?int $userId, ?int $referrer): string
    {
        return DB::transaction(function () use ($cart, $input, $userId, $referrer) {
            // All retries for this checkout serialize, including concurrent requests on different workers.
            DB::select('select pg_advisory_xact_lock(hashtextextended(?, 0))', [$input['checkout_token']]);
            $existing = DB::table('orders')->where('checkout_token', $input['checkout_token'])->value('reference');
            if ($existing) {
                return $existing;
            }
            $reward = $input['reward_code'] ?? null;
            $quote = $this->quotes->calculate($cart, $input['zone_id'] ?? null, $reward, $userId, true);
            $summary = $quote['cart'];
            $this->require((bool) $summary['items'], 'cart', __('Your bag is empty.'));
            $this->require(empty($summary['issues']), 'cart', implode(' ', $summary['issues']));
            if ($summary['requires_delivery']) {
                $this->require((bool) $quote['zone'], 'zone_id', __('Choose a supported delivery area before paying.'));
                $this->require(filled($input['address'] ?? null), 'address', __('Enter the street and building for delivery.'));
                $this->require(filled($input['phone'] ?? null), 'phone', __('Enter a phone number for the courier.'));
            }
            $this->require(! $summary['requires_service'] || filled($input['service_brief'] ?? null), 'service_brief', __('Tell us what you need for the service.'));
            $method = $summary['total_minor'] === 0
                ? ['id' => 'reward', 'mode' => 'store', 'instructions' => __('No payment is due.')]
                : (PaymentMethods::all()[$input['method']] ?? null);
            $this->require((bool) $method, 'method', __('This payment method is unavailable.'));
            $this->require($summary['total_minor'] === (int) $input['quoted_total_minor'], 'quoted_total_minor', __('Your total changed. Review a fresh quote before paying.'));
            $reference = 'BC-'.strtoupper((string) Str::ulid());
            $order = DB::table('orders')->insertGetId([
                'reference' => $reference, 'checkout_token' => $input['checkout_token'], 'user_id' => $userId,
                'name' => $input['name'], 'email' => $input['email'],
                'phone' => $summary['requires_delivery'] ? $input['phone'] : null,
                'address' => $summary['requires_delivery'] ? $input['address'] : null,
                'zone_id' => $quote['zone']->id ?? null, 'zone_name' => $quote['zone']->name ?? null,
                'subtotal_minor' => $summary['subtotal_minor'], 'discount_minor' => $summary['discount_minor'],
                'delivery_minor' => $summary['delivery_minor'], 'total_minor' => $summary['total_minor'],
                'created_at' => now(), 'updated_at' => now(),
            ]);
            foreach ($summary['items'] as $line) {
                unset($line['slug'], $line['image']);
                $line['components'] = json_encode($line['components'], JSON_THROW_ON_ERROR);
                DB::table('order_lines')->insert(['order_id' => $order] + $line);
            }
            foreach ($quote['stock'] as $productId => $quantity) {
                DB::table('products')->where('id', $productId)->decrement('stock', $quantity);
                DB::table('reserved_stock')->insert(['order_id' => $order, 'product_id' => $productId, 'quantity' => $quantity]);
            }
            if ($summary['requires_delivery']) {
                DB::table('shipments')->insert(['order_id' => $order, 'created_at' => now(), 'updated_at' => now()]);
            }
            foreach ($quote['services'] as $productId => $service) {
                DB::table('service_orders')->insert($service + ['order_id' => $order, 'product_id' => $productId,
                    'brief' => $input['service_brief'], 'created_at' => now(), 'updated_at' => now()]);
            }
            foreach ($quote['files'] as $file) {
                DB::table('order_files')->insert(['order_id' => $order, 'digital_file_id' => $file]);
            }
            if ($reward) {
                $amount = $this->programs->redeemReward($reward, $userId, $order, $summary['subtotal_minor'], $summary['items']);
                $this->require($amount === $summary['discount_minor'], 'reward_code', __('The reward changed. Review your total.'));
            }
            $this->programs->attribute($order, $referrer);
            DB::table('payment_attempts')->insert(['order_id' => $order, 'reference' => $reference, 'method' => $method['id'],
                'mode' => $method['mode'], 'instructions' => $method['instructions'], 'created_at' => now(), 'updated_at' => now()]);
            OrderLifecycle::event($order, 'order_created', $userId);
            if ($summary['total_minor'] === 0) {
                app(OrderLifecycle::class)->settle($order, 'zero-'.$reference);
            }

            return $reference;
        }, 3);
    }

    private function require(bool $condition, string $field, string $message): void
    {
        if (! $condition) {
            throw ValidationException::withMessages([$field => $message]);
        }
    }
}
