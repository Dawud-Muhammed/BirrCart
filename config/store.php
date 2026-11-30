<?php

return [
    'vercel_proxy' => env('TRUST_VERCEL_PROXY', false),
    'indexable' => env('STORE_INDEXABLE', false),
    'whatsapp' => env('STORE_WHATSAPP_URL'),
    'telegram' => env('STORE_TELEGRAM_URL'),
];
