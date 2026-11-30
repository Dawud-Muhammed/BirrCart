<?php

namespace App\Commerce;

final class PaymentMethods
{
    /** @return array<string,array{id:string,label:string,label_am:string,mode:string,instructions:string}> */
    public static function all(): array
    {
        $methods = [];
        $mode = config('commerce.chapa_mode');
        if (config('commerce.chapa_enabled') && self::canContinue('chapa', $mode)) {
            $methods['chapa'] = ['id' => 'chapa', 'label' => $mode === 'test' ? 'Chapa test checkout' : 'Pay online with Chapa',
                'label_am' => $mode === 'test' ? 'የቻፓ ሙከራ' : 'በቻፓ ይክፈሉ', 'mode' => $mode,
                'instructions' => __('Pay through the secure hosted checkout. Confirmation is automatic.')];
        }
        if (config('commerce.manual_enabled') && filled(config('commerce.manual_instructions'))) {
            $methods['manual'] = ['id' => 'manual', 'label' => 'Bank transfer', 'label_am' => 'የባንክ ዝውውር',
                'mode' => app()->environment('testing') ? 'demo' : 'live',
                'instructions' => config('commerce.manual_instructions')];
        }
        if (self::canContinue('sandbox', 'demo')) {
            $methods['sandbox'] = ['id' => 'sandbox', 'label' => 'Demo payment · no money moves',
                'label_am' => 'የሙከራ ክፍያ · ገንዘብ አይተላለፍም', 'mode' => 'demo',
                'instructions' => __('Simulate a successful payment on your order page. No money moves.')];
        }

        return $methods;
    }

    public static function canContinue(string $method, string $mode): bool
    {
        if ($mode !== 'live' && ! app()->environment('testing')) {
            return false;
        }

        return match ($method) {
            'chapa' => self::chapaCredentialsReady($mode),
            'manual' => in_array($mode, ['live', 'demo'], true),
            'sandbox' => $mode === 'demo' && config('commerce.sandbox_enabled'),
            default => false,
        };
    }

    public static function chapaCredentialsReady(string $mode): bool
    {
        $secret = (string) config('commerce.chapa_secret');

        return $mode === config('commerce.chapa_mode') && in_array($mode, ['test', 'live'], true)
            && str_starts_with($secret, $mode === 'test' ? 'CHASECK_TEST-' : 'CHASECK-')
            && ($mode === 'live' || app()->environment('testing'));
    }
}
