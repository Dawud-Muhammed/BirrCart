<?php

return [
    'sandbox_enabled' => env('COMMERCE_SANDBOX_ENABLED', false),
    'chapa_enabled' => env('CHAPA_ENABLED', false),
    'chapa_mode' => env('CHAPA_MODE', 'test'),
    'chapa_secret' => env('CHAPA_SECRET'),
    'manual_enabled' => env('MANUAL_PAYMENT_ENABLED', false),
    'manual_instructions' => env('MANUAL_PAYMENT_INSTRUCTIONS'),
    'allow_cancellation' => env('ORDER_CANCELLATION_ENABLED', false),
    'allow_refund_recording' => env('REFUND_RECORDING_ENABLED', false),
    'revoke_refunded_files' => env('REFUND_REVOKE_FILES', true),
];
