<?php

namespace App\Http\Middleware;

use App\Storefront\ValidationMessages;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $settings = DB::table('program_settings')->where('id', 1)->firstOrFail();

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'locale' => app()->getLocale(),
            'validationTranslations' => fn () => (object) ValidationMessages::forPage($request),
            'csrfToken' => fn () => $request->session()->token(),
            'cartCount' => fn () => array_sum($request->session()->get('cart', [])),
            'affiliateEnabled' => (bool) $settings->affiliate_enabled,
            'spinEnabled' => (bool) ($settings->spin_enabled && $settings->rules_approved_at && $settings->rewards_approved_at),
            'staging' => app()->environment('local', 'staging'),
            'support' => ['whatsapp' => $settings->whatsapp_url ?: config('store.whatsapp'), 'telegram' => $settings->telegram_url ?: config('store.telegram')],

            'auth' => [
                'user' => $request->user(),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
