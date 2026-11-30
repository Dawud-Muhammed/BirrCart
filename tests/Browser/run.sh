#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
export APP_ENV=testing DB_CONNECTION=pgsql DB_DATABASE=birrcart_browser DB_URL= APP_URL=http://127.0.0.1:8043
export SESSION_DRIVER=database QUEUE_CONNECTION=database CACHE_STORE=database COMMERCE_SANDBOX_ENABLED=true CHAPA_ENABLED=false MANUAL_PAYMENT_ENABLED=false
export STORE_INDEXABLE=false MAIL_MAILER=smtp MAIL_HOST=127.0.0.1 MAIL_PORT=11026 MAIL_SCHEME=smtp MAIL_FROM_ADDRESS=store@example.test
# Verify the actual PostgreSQL connection before resetting the browser fixtures.
php <<'PHP'
<?php
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
$db = Illuminate\Support\Facades\DB::connection();
if (! $app->environment('testing') || $db->getDriverName() !== 'pgsql'
    || $db->getDatabaseName() !== 'birrcart_browser'
    || $db->selectOne('select current_database() as name')->name !== 'birrcart_browser') {
    throw new RuntimeException('The browser tests require the dedicated birrcart_browser database.');
}
PHP
php artisan migrate:fresh --seed --force
npx playwright test "$@"
