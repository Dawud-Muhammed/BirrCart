<?php

namespace App\Http\Middleware;

use App\Storefront\StoreLanguage;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class StoreResponse
{
    /** @param Closure(Request): Response $next */
    public function handle(Request $request, Closure $next): Response
    {
        app()->setLocale(StoreLanguage::preferred($request));
        $response = $next($request);
        if (! config('store.indexable') || ! $request->routeIs('home', 'store.shop', 'store.services', 'store.digital-products', 'store.product', 'store.about', 'store.contact', 'store.privacy', 'store.support', 'store.sitemap')) {
            $response->headers->set('X-Robots-Tag', 'noindex, nofollow');
        }
        // The navigation and cart count are personalized, even on public catalog pages.
        $response->headers->set('Cache-Control', 'private, no-store');
        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');

        return $response;
    }
}
