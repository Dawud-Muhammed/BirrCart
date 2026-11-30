<?php

namespace App\Storefront;

use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Translation\Translator;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Validator;

final class ValidationMessages
{
    /**
     * A form may remain open while the shopper changes language. Keep translations
     * of its visible errors without retaining the values the shopper entered.
     */
    public static function remember(ValidationException $exception, Request $request): void
    {
        if (! $request->hasSession() || ! $request->header('X-Inertia') || ! $exception->validator instanceof Validator) {
            return;
        }

        /** @var Translator $translator */
        $translator = app('translator');
        $messages = $exception->validator->errors()->all();
        $pairs = [];
        $match = function (string $english, string $amharic) use (&$pairs, $messages): void {
            if ($english !== $amharic && (in_array($english, $messages, true) || in_array($amharic, $messages, true))) {
                $pairs[$english] = $amharic;
            }
        };
        foreach ($translator->getLoader()->load('am', '*', '*') as $english => $amharic) {
            $match($english, $amharic);
        }
        foreach (['auth', 'passwords'] as $group) {
            foreach ($translator->get($group, [], 'en') as $key => $english) {
                $match($english, $translator->get($group.'.'.$key, [], 'am'));
            }
        }

        // Format failed rules in each language. Re-running validation could
        // repeat database queries or a custom rule with external side effects.
        $amharicTranslator = clone $translator;
        $amharicTranslator->setLocale('am');
        $englishTranslator = clone $translator;
        $englishTranslator->setLocale('en');
        $englishValidator = clone $exception->validator;
        $englishValidator->setTranslator($englishTranslator);
        $amharicValidator = clone $exception->validator;
        $amharicValidator->setTranslator($amharicTranslator);
        foreach ($exception->validator->failed() as $field => $rules) {
            foreach ($rules as $rule => $parameters) {
                if (str_contains($rule, '\\')) {
                    // A custom rule provides its own message, checked above.
                    continue;
                }
                $key = 'validation.'.Str::snake($rule);
                $source = $englishTranslator->get($key);
                $target = $amharicTranslator->get($key);
                foreach ((array) $source as $type => $template) {
                    $translation = is_array($target) ? ($target[$type] ?? null) : $target;
                    if (is_string($template) && is_string($translation) && $translation !== $key && $template !== $key && $template !== $translation) {
                        $match($englishValidator->makeReplacements($template, $field, $rule, $parameters),
                            $amharicValidator->makeReplacements($translation, $field, $rule, $parameters));
                    }
                }
            }
        }
        $origin = $request->getSchemeAndHttpHost();
        $referer = (string) $request->headers->get('referer');
        $path = str_starts_with($referer, $origin.'/') ? parse_url($referer, PHP_URL_PATH) : $request->getPathInfo();
        $request->session()->put('validation_translations', ['path' => $path, 'pairs' => $pairs]);
    }

    /** @return array<string, string> */
    public static function forPage(Request $request): array
    {
        $last = $request->session()->get('validation_translations');

        return ($last['path'] ?? null) === $request->getPathInfo() ? $last['pairs'] : [];
    }
}
