<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class RequireRole
{
    /** @param Closure(Request): Response $next */
    public function handle(Request $request, Closure $next, string $role): Response
    {
        $user = $request->user();
        abort_unless($user && $user->role === $role, 403);
        if ($role === 'owner') {
            if (! $user->two_factor_confirmed_at) {
                return redirect()->route('security.edit');
            }
            if ((int) $request->session()->get('mfa.user_id') !== $user->id) {
                auth()->logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();

                return redirect()->guest(route('login'));
            }
        }

        return $next($request);
    }
}
