<?php

use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\RequireRole;
use App\Http\Middleware\StoreResponse;
use App\Storefront\StoreLanguage;
use App\Storefront\ValidationMessages;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias(['role' => RequireRole::class]);
        $middleware->encryptCookies(except: ['appearance', 'sidebar_state', 'birrcart_language']);

        $middleware->web(append: [
            StoreResponse::class,
            HandleAppearance::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(function (ValidationException $exception, Request $request): void {
            ValidationMessages::remember($exception, $request);
        });
        $exceptions->respond(function (Response $response, Throwable $exception, Request $request): Response {
            $language = StoreLanguage::errorChoice($request);
            if ($language !== null && $response->getStatusCode() >= 400 && ! $request->expectsJson()) {
                $response->headers->setCookie(StoreLanguage::cookie($language));
                $response->headers->set('Cache-Control', 'private, no-store');
            }

            return $response;
        });
        $exceptions->report(function (QueryException $exception) {
            // SQL bindings can contain checkout addresses. Keep operational error codes only.
            Log::error('Database operation failed', [
                'sqlstate' => $exception->getCode(), 'route' => request()->route()?->getName(),
            ]);
        })->stop();
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
