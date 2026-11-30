#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
export APP_ENV=testing DB_CONNECTION=pgsql DB_DATABASE=birrcart_browser DB_URL= APP_URL=http://127.0.0.1:8043
export SESSION_DRIVER=database QUEUE_CONNECTION=database CACHE_STORE=database COMMERCE_SANDBOX_ENABLED=true CHAPA_ENABLED=false MANUAL_PAYMENT_ENABLED=false
export STORE_INDEXABLE=false MAIL_MAILER=smtp MAIL_HOST=127.0.0.1 MAIL_PORT=11026 MAIL_SCHEME=smtp MAIL_FROM_ADDRESS=store@example.test
# Only these dedicated synthetic records are reset; connection target is checked in PHP.
php -r 'require "vendor/autoload.php"; $a=require "bootstrap/app.php"; $a->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap(); if (!$a->environment("testing") || Illuminate\Support\Facades\DB::connection()->getDatabaseName() !== "birrcart_browser") exit(1);'
php artisan migrate:fresh --seed --force
npx playwright test "$@"
