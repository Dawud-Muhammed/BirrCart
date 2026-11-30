<?php

namespace App\Http\Controllers\Commerce;

use App\Commerce\Chapa;
use App\Commerce\Order;
use App\Commerce\OrderLifecycle;
use App\Commerce\PaymentMethods;
use App\Jobs\ReconcilePayment;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Inertia\Inertia;
use Inertia\Response;
use League\Flysystem\FilesystemException;
use Symfony\Component\HttpFoundation\Response as HttpResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class OrderController
{
    public function show(Order $order): Response
    {
        Gate::authorize('view', $order);
        $attempt = DB::table('payment_attempts')->where('order_id', $order->id)->firstOrFail();
        $canPay = $attempt->status === 'pending' && PaymentMethods::canContinue($attempt->method, $attempt->mode);
        $entitlements = DB::table('entitlements as e')->join('digital_files as f', 'e.digital_file_id', '=', 'f.id')
            ->where('e.order_id', $order->id)->whereNull('e.revoked_at')->get(['e.id', 'f.name'])
            ->map(fn ($file) => ['name' => $file->name, 'url' => URL::temporarySignedRoute('commerce.download', now()->addMinutes(5),
                ['order' => $order->reference, 'entitlement' => $file->id])]);

        return Inertia::render('store/Order', [
            'order' => $order->only(['reference', 'name', 'status', 'payment_status', 'subtotal_minor', 'discount_minor', 'delivery_minor', 'total_minor', 'created_at'])
                + ['method' => $attempt->method, 'mode' => $attempt->mode],
            'items' => DB::table('order_lines')->where('order_id', $order->id)->get(['name', 'name_am', 'kind', 'quantity', 'total_minor']),
            'shipment' => DB::table('shipments')->where('order_id', $order->id)->first(['status', 'reason']),
            'services' => DB::table('service_orders')->where('order_id', $order->id)->get(['name', 'status']),
            'downloads' => $entitlements,
            'history' => DB::table('order_events')->where('order_id', $order->id)->where('public', true)->orderBy('id')->get(['event', 'created_at']),
            'can_pay' => $canPay, 'payment_url' => $canPay ? $attempt->payment_url : null,
            'instructions' => $canPay && $attempt->method !== 'chapa' ? $attempt->instructions : null,
            'guest_access_url' => $order->user_id === null ? URL::temporarySignedRoute('commerce.guest', now()->addDays(7), ['order' => $order->reference]) : null,
        ]);
    }

    public function guest(Request $request, Order $order): RedirectResponse
    {
        abort_unless($order->user_id === null, 404);
        if (! in_array($order->reference, $request->session()->get('guest_orders', []), true)) {
            $request->session()->push('guest_orders', $order->reference);
        }

        return redirect()->route('commerce.order', $order);
    }

    public function download(Order $order, int $entitlement): StreamedResponse
    {
        Gate::authorize('view', $order);
        $file = DB::table('entitlements as e')->join('digital_files as f', 'e.digital_file_id', '=', 'f.id')
            ->where('e.order_id', $order->id)->where('e.id', $entitlement)->whereNull('e.revoked_at')
            ->firstOrFail(['f.disk', 'f.path', 'f.name']);
        abort_unless(in_array($file->disk, ['local', 's3'], true), 404);
        $storage = Storage::disk($file->disk);
        try {
            $stream = $storage->readStream($file->path);
        } catch (FilesystemException) {
            $stream = null;
        }
        if (! is_resource($stream)) {
            OrderLifecycle::event($order->id, 'download_unavailable', null, null, false);
            abort(503, __('This file is temporarily unavailable. Contact support with your order number.'));
        }

        return response()->streamDownload(function () use ($stream, $order) {
            try {
                fpassthru($stream);
            } catch (\Throwable $exception) {
                OrderLifecycle::event($order->id, 'download_unavailable', null, null, false);
                throw $exception;
            } finally {
                fclose($stream);
            }
        }, $file->name, ['Cache-Control' => 'private, no-store', 'X-Content-Type-Options' => 'nosniff', 'Content-Type' => 'application/octet-stream']);
    }

    public function sandbox(Order $order, OrderLifecycle $lifecycle): RedirectResponse
    {
        Gate::authorize('view', $order);
        abort_unless(isset(PaymentMethods::all()['sandbox']) && DB::table('payment_attempts')->where('order_id', $order->id)
            ->where('method', 'sandbox')->where('mode', 'demo')->exists(), 404);
        $lifecycle->settle($order->id, 'demo-'.$order->reference);

        return redirect()->route('commerce.order', $order);
    }

    public function evidence(Request $request, Order $order): RedirectResponse
    {
        Gate::authorize('view', $order);
        $input = $request->validate(['evidence' => ['required', 'string', 'min:3', 'max:300']]);
        DB::transaction(function () use ($order, $input, $request) {
            $locked = DB::table('orders')->where('id', $order->id)->lockForUpdate()->firstOrFail();
            abort_unless($locked->status === 'pending_payment', 409);
            $attempt = DB::table('payment_attempts')->where('order_id', $order->id)->where('method', 'manual')->where('status', 'pending')->lockForUpdate()->firstOrFail();
            abort_unless(PaymentMethods::canContinue($attempt->method, $attempt->mode), 409);
            DB::table('payment_attempts')->where('id', $attempt->id)->update(['evidence' => $input['evidence'], 'updated_at' => now()]);
            OrderLifecycle::event($order->id, 'evidence_submitted', $request->user()?->id, $input['evidence'], false);
        });

        return redirect()->route('commerce.order', $order);
    }

    public function pay(Order $order, Chapa $gateway): HttpResponse
    {
        Gate::authorize('view', $order);

        return Inertia::location($gateway->start($order));
    }

    public function callback(string $reference): HttpResponse
    {
        $attempt = DB::table('payment_attempts')->where('reference', $reference)->where('method', 'chapa')->where('status', 'pending')->first();
        if ($attempt) {
            ReconcilePayment::dispatch($attempt->id)->afterCommit();
        }

        return response()->noContent();
    }
}
