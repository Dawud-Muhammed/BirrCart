<?php

namespace App\Commerce;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;
use RuntimeException;

final class Chapa
{
    private function client(\stdClass $attempt): PendingRequest
    {
        if (! PaymentMethods::chapaCredentialsReady($attempt->mode)) {
            throw ValidationException::withMessages(['payment' => __('The configured payment account is unavailable.')]);
        }

        return Http::baseUrl('https://api.chapa.co/v1')->acceptJson()->asJson()
            ->withToken(config('commerce.chapa_secret'))->withoutRedirecting()->connectTimeout(3)->timeout(8);
    }

    public function start(Order $order): string
    {
        return Cache::lock('chapa-start:'.$order->id, 20)->block(4, function () use ($order) {
            $attempt = DB::table('payment_attempts')->where('order_id', $order->id)->firstOrFail();
            abort_unless($attempt->method === 'chapa' && $attempt->status === 'pending' && ! $attempt->cancellation_requested_at, 409);
            abort_unless(PaymentMethods::canContinue($attempt->method, $attempt->mode), 409);
            if ($attempt->payment_url) {
                return $attempt->payment_url;
            }
            DB::table('payment_attempts')->where('id', $attempt->id)->update(['initialization_requested_at' => now()]);
            $name = explode(' ', trim($order->name), 2);
            $storeUrl = rtrim((string) config('app.url'), '/');
            try {
                $response = $this->client($attempt)->post('transaction/initialize', [
                    'amount' => intdiv($order->total_minor, 100).'.'.str_pad((string) ($order->total_minor % 100), 2, '0', STR_PAD_LEFT),
                    'currency' => $order->currency, 'tx_ref' => $attempt->reference,
                    'email' => $order->email, 'first_name' => $name[0], 'last_name' => $name[1] ?? $name[0],
                    'callback_url' => $storeUrl.route('commerce.callback', $attempt->reference, absolute: false),
                    'return_url' => $storeUrl.route('commerce.order', $order->reference, absolute: false),
                ]);
                $url = $response->json('data.checkout_url');
                if ($response->successful() && $response->json('status') === 'success' && is_string($url)
                    && parse_url($url, PHP_URL_SCHEME) === 'https' && parse_url($url, PHP_URL_HOST) === 'checkout.chapa.co') {
                    DB::table('payment_attempts')->where('id', $attempt->id)->update(['payment_url' => $url, 'issue' => null, 'updated_at' => now()]);

                    return $url;
                }
            } catch (ConnectionException) {
                // A timed-out initialize may still exist remotely. Reuse its merchant reference.
            }
            $this->issue($attempt->id, 'initialization_unconfirmed');
            throw ValidationException::withMessages(['payment' => __('Payment setup is pending. Your order was saved. Retry from this page or contact support.')]);
        });
    }

    public function verify(int $attemptId): void
    {
        $attempt = DB::table('payment_attempts')->where('id', $attemptId)->first();
        if (! $attempt || $attempt->method !== 'chapa' || $attempt->status !== 'pending' || ($attempt->mode !== 'live' && ! app()->environment('testing'))) {
            return;
        }
        $order = DB::table('orders')->where('id', $attempt->order_id)->firstOrFail();
        DB::table('payment_attempts')->where('id', $attemptId)->update(['last_checked_at' => now()]);
        try {
            $response = $this->client($attempt)->get('transaction/verify/'.rawurlencode($attempt->reference));
        } catch (ConnectionException) {
            $this->issue($attemptId, 'provider_unavailable');
            throw new RuntimeException('Payment status service is unreachable.');
        }
        if ($response->status() === 404) {
            return;
        }
        if (! $response->successful()) {
            $this->issue($attemptId, 'provider_unavailable');
            throw new RuntimeException('Payment status service returned HTTP '.$response->status().'.');
        }
        $data = $response->json('data');
        if (! is_array($data) || ! in_array($data['status'] ?? null, ['success', 'failed'], true)) {
            return;
        }
        $reference = $data['reference'] ?? null;
        if (($data['tx_ref'] ?? null) !== $attempt->reference || ($data['currency'] ?? null) !== $order->currency
            || ($data['mode'] ?? null) !== $attempt->mode || self::minor($data['amount'] ?? null) !== (int) $order->total_minor) {
            $this->issue($attemptId, 'transaction_mismatch');

            return;
        }
        if ($data['status'] === 'failed') {
            DB::transaction(function () use ($order, $attemptId) {
                $changed = DB::table('orders')->where('id', $order->id)->where('payment_status', 'pending')
                    ->where('status', 'pending_payment')->update(['payment_status' => 'failed', 'updated_at' => now()]);
                if ($changed) {
                    $this->issue($attemptId, 'provider_reports_failure');
                    OrderLifecycle::event($order->id, 'payment_failed');
                }
            });

            return;
        }
        if ($response->json('status') !== 'success' || ! is_string($reference) || $reference === '' || strlen($reference) > 200) {
            $this->issue($attemptId, 'transaction_mismatch');

            return;
        }
        app(OrderLifecycle::class)->settle($order->id, $reference);
    }

    public function finishRequestedCancellation(int $attemptId): void
    {
        $id = DB::table('payment_attempts')->where('id', $attemptId)->whereNotNull('cancellation_requested_at')->value('order_id');
        if ($id === null) {
            return;
        }
        Cache::lock('chapa-start:'.$id, 24)->block(4, function () use ($attemptId, $id) {
            $attempt = DB::table('payment_attempts')->where('id', $attemptId)->firstOrFail();
            if ($attempt->status !== 'pending') {
                return;
            }
            if (! $attempt->provider_closed_at) {
                if ($attempt->initialization_requested_at) {
                    $this->closeHostedLink($attempt);
                }
                DB::table('payment_attempts')->where('id', $attemptId)->update(['provider_closed_at' => now(), 'updated_at' => now()]);
            }
            app(OrderLifecycle::class)->cancel($id, $attempt->cancellation_actor_id, $attempt->cancellation_reason);
        });
    }

    private function closeHostedLink(\stdClass $attempt): void
    {
        try {
            $response = $this->client($attempt)->put('transaction/cancel/'.rawurlencode($attempt->reference));
        } catch (ConnectionException) {
            throw ValidationException::withMessages(['payment' => __('Provider cancellation is unconfirmed. Reconcile before retrying.')]);
        }
        if (! $response->successful() || $response->json('status') !== 'success') {
            throw ValidationException::withMessages(['payment' => __('Provider cancellation is unconfirmed. Reconcile before retrying.')]);
        }
    }

    private function issue(int $id, string $issue): void
    {
        DB::table('payment_attempts')->where('id', $id)->where('status', 'pending')->update(['issue' => $issue, 'updated_at' => now()]);
    }

    private static function minor(mixed $value): ?int
    {
        if (! is_numeric($value) || ! preg_match('/\A([0-9]{1,12})(?:\.([0-9]{1,2}))?\z/', (string) $value, $parts)) {
            return null;
        }

        return ((int) $parts[1] * 100) + (int) str_pad($parts[2] ?? '', 2, '0');
    }
}
