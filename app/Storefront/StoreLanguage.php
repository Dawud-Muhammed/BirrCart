<?php

namespace App\Storefront;

use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Cookie;

final class StoreLanguage
{
    public const string COOKIE = 'birrcart_language';

    public static function preferred(Request $request): string
    {
        $stored = $request->cookie(self::COOKIE);
        if (! in_array($stored, ['en', 'am'], true) && $request->hasSession()) {
            $stored = $request->session()->get('locale');
        }

        return in_array($stored, ['en', 'am'], true)
            ? $stored
            : ($request->getPreferredLanguage(['en', 'am']) ?? 'en');
    }

    public static function errorChoice(Request $request): ?string
    {
        $choice = $request->query('view_language');

        return $request->isMethod('GET') && in_array($choice, ['en', 'am'], true) ? $choice : null;
    }

    public static function cookie(string $language): Cookie
    {
        // The standalone error page can switch even when the store is offline.
        return cookie(self::COOKIE, $language, 60 * 24 * 365, httpOnly: false);
    }
}
