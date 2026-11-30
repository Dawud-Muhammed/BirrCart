<?php

namespace App\Http\Controllers\Commerce;

use App\Commerce\CartQuote;
use App\Commerce\Checkout;
use App\Commerce\PaymentMethods;
use App\Growth\Programs;
use App\Http\Requests\Commerce\CheckoutRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class CartController
{
    public function __construct(private CartQuote $quotes) {}

    public function cart(Request $request): Response
    {
        return $this->render($request, 'store/Cart');
    }

    public function checkout(Request $request): Response
    {
        return $this->render($request, 'store/Checkout');
    }

    private function render(Request $request, string $page): Response
    {
        $token = $request->session()->get('checkout_token', (string) Str::uuid());
        $request->session()->put('checkout_token', $token);
        if ($page === 'store/Checkout' && $request->session()->get('cart', [])) {
            DB::table('checkout_visits')->insertOrIgnore(['checkout_token' => $token, 'started_at' => now()]);
        }

        return Inertia::render($page, [
            'cart' => $this->quotes->calculate($request->session()->get('cart', []), null, null, $request->user()?->id)['cart'],
            'zones' => DB::table('delivery_zones')->where('active', true)->orderBy('name')->get(['id', 'name', 'name_am', 'fee_minor']),
            'checkout_token' => $token,
            'methods' => array_values(PaymentMethods::all()),
            'has_reward' => $page === 'store/Checkout' && $request->user() && DB::table('spins')
                ->where('user_id', $request->user()->id)->whereNotNull('code')->whereNull('order_id')
                ->where('expires_at', '>', now())->where('value_minor', '>', 0)->exists(),
        ]);
    }

    public function quote(Request $request): JsonResponse
    {
        $data = $request->validate(['zone_id' => ['nullable', 'integer'], 'reward_code' => ['nullable', 'string', 'max:80']]);

        return response()->json($this->quotes->calculate($request->session()->get('cart', []), $data['zone_id'] ?? null,
            $data['reward_code'] ?? null, $request->user()?->id)['cart']);
    }

    public function add(Request $request): RedirectResponse
    {
        $data = $request->validate(['product_id' => ['required', 'integer', 'min:1'], 'quantity' => ['required', 'integer', 'between:1,99']]);
        $id = (int) $data['product_id'];
        $cart = $request->session()->get('cart', []);
        if (! DB::table('products')->where('id', $id)->where('active', true)->exists()) {
            throw ValidationException::withMessages(['product_id' => __('This item is unavailable.')]);
        }
        $cart[$id] = (int) ($cart[$id] ?? 0) + (int) $data['quantity'];
        if (count($cart) > 60 || $cart[$id] > 99) {
            throw ValidationException::withMessages(['quantity' => __('Your bag has reached its item limit.')]);
        }
        $request->session()->put('cart', $cart);

        return back();
    }

    public function change(Request $request, int $product): RedirectResponse
    {
        $data = $request->validate(['quantity' => ['required', 'integer', 'between:1,99']]);
        $cart = $request->session()->get('cart', []);
        abort_unless(isset($cart[$product]), 404);
        $cart[$product] = (int) $data['quantity'];
        $request->session()->put('cart', $cart);

        return back();
    }

    public function remove(Request $request, int $product): RedirectResponse
    {
        $request->session()->forget('cart.'.$product);

        return back();
    }

    public function submit(CheckoutRequest $request, Checkout $checkout, Programs $programs): RedirectResponse
    {
        $input = $request->validated();
        $session = $request->session();
        if ($input['checkout_token'] === $session->get('last_checkout_token')) {
            return redirect()->route('commerce.order', $session->get('last_checkout_reference'));
        }
        if ($session->get('checkout_token') !== $input['checkout_token']) {
            throw ValidationException::withMessages(['checkout_token' => __('Refresh checkout to review your current bag.')]);
        }
        $ref = $checkout->submit($session->get('cart', []), $input, $request->user()?->id, $programs->activeReferral($request));
        if (! $request->user()) {
            $session->push('guest_orders', $ref);
        }
        $session->put(['last_checkout_token' => $input['checkout_token'], 'last_checkout_reference' => $ref]);
        $session->forget(['cart', 'checkout_token']);

        return redirect()->route('commerce.order', $ref);
    }
}
