# BirrCart

Laravel 13 storefront for a single Addis Ababa business. Source development happens on the development branch.

## Run the project

Install PHP 8.4 or later with PDO PostgreSQL, DOM, XML, cURL, mbstring, intl and ZIP, Composer 2, PostgreSQL and Node 24.16+ or 26 with npm. Create separate birrcart and birrcart_test databases and a login for this project. The test database is disposable.

```sh
cp .env.example .env
# Set DB_HOST, DB_PORT, DB_USERNAME and DB_PASSWORD in .env.
composer install
php artisan key:generate
php artisan migrate
npm ci
npm run build:ssr
php artisan serve
```

In separate terminals start `php artisan inertia:start-ssr`, `php artisan queue:work --tries=4 --timeout=60` and `php artisan schedule:work`. Run `vendor/bin/pest`, `vendor/bin/pint --test`, `vendor/bin/phpstan analyse`, `npm run types:check`, `npm run lint` and `npm run build:ssr`. Local PostgreSQL uses dedicated application and test databases. Enable a mail transport for verification and recovery emails before inviting real accounts.

See [milestones](MILESTONES.md) for acceptance demonstrations and decisions. The identity layer derives from the Laravel React starter kit, with Buildr serving as a read-only engineering reference.
