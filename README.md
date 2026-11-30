# BirrCart

BirrCart is a mobile-first, English and Amharic store for a single Addis Ababa merchant. A buyer can pay once for a notebook and a planner, download the purchased PDF after confirmation and follow the notebook through delivery by the merchant’s staff. Prices are in Ethiopian birr. [Storefront design and catalog artwork](docs/design.md)

## Open the store on the owner's PC

Open [the local store](http://127.0.0.1:8042) or [the owner workspace](http://127.0.0.1:8042/owner). In the project directory, run `bash scripts/start-local` after a reboot. The shop and local mailbox listen on loopback. Browse the products, add a notebook, printable or pack to your cart, and choose your delivery area for the total in birr.

Chapa hosted checkout and owner-verified bank transfers are implemented. Customers see a payment method only when the merchant has configured it. With neither available, checkout explains that payment is unavailable and keeps the cart. Simulated payments are restricted to automated tests. [Payment setup and verification](docs/payments.md)

The local owner login is `owner@birrcart.test`. From the owner's signed-in desktop, copy its password from the system keyring directly to the clipboard. Paste it into the login field, enroll an authenticator under **Account security** and store the recovery codes in the owner's password manager.

```sh
secret-tool lookup application BirrCart environment local account owner@birrcart.test | wl-copy --trim-newline
```

The [private local mailbox](http://127.0.0.1:18025) uses the name `owner` and the same local password. It captures registration and password-reset links for local development. For a real store, grant the owner access to the hosting team, database and private bucket through each provider’s account invitations. Register and verify the owner's actual email address, then have the authorized site operator run `php artisan store:grant-owner owner@example.org` with that address.

## Run a fresh checkout

Use PHP 8.4+ with PDO PostgreSQL, cURL, DOM, XML, mbstring, intl, pcntl, bcmath and zip, Composer 2, PostgreSQL and its client utilities, and Node 24.16+ or Node 26 with npm. The two lockfiles pin the build. The frontend uses React 19, Inertia 3, Tailwind 4, Radix/shadcn primitives, Lucide, Wayfinder and Vite Plus. Vite resolves to the matching Vite Plus core via the package override.

1. Clone this repository and switch to `ui/redesign` for the redesigned storefront. Create a PostgreSQL login and three separate databases owned by it: `birrcart`, `birrcart_test` and `birrcart_browser`. The last two are disposable. The independent restore and contention drills document their own prerequisites.
2. Copy `.env.example` to `.env`. Set the database host, port, user and password. Set `APP_URL=http://127.0.0.1:8000`. For local development set `APP_ENV=local` and leave `COMMERCE_SANDBOX_ENABLED=false`. Start a local Mailpit SMTP server on port 1025 or configure the `MAIL_*` values for another local receiver.
3. Install dependencies, create the application key once, migrate, seed synthetic data and build the client and server-rendered pages.

```sh
composer install
php artisan key:generate
php artisan migrate --seed
npm ci
npm run build:ssr
```

Run each process in its own terminal from the project root. On the provisioned PC, `source .local/activate` first to select its private PHP and PostgreSQL tools.

```sh
php artisan serve --no-reload --host=127.0.0.1 --port=8000
php artisan inertia:start-ssr
php artisan queue:work database --tries=4 --timeout=45 --sleep=2
php artisan schedule:work
```

Open [the fresh installation](http://127.0.0.1:8000). For production use managed TLS, persistent services, real inventory, approved methods and secure provider settings. Production rejects the demonstration seeder.

## Verify changes

```sh
npm run build:ssr
npm run types:check
npm run lint
vendor/bin/pint --test
vendor/bin/phpstan analyse --no-progress --memory-limit=1G
vendor/bin/pest
composer audit
npm audit --audit-level=high
APP_ENV=testing DB_DATABASE=birrcart_test php tests/Concurrency/RewardRedemption.php
APP_ENV=testing DB_DATABASE=birrcart_test php tests/Recovery/RestoreDrill.php
APP_ENV=testing DB_DATABASE=birrcart_test php tests/Operations/QueueProof.php
```

For the browser tests, start the built SSR service and a **separate, test-only** Mailpit with SMTP on 11026 and HTTP on 18026. Run `npx playwright install --with-deps chromium` and `bash tests/Browser/run.sh`. The script refreshes and seeds only `birrcart_browser`. Playwright checks the committed screenshots. Update snapshots deliberately after inspecting a design change.

## Handover

| Need | Where to go |
|---|---|
| Daily catalog, private files, payments, assignments, affiliates and prizes | [Owner guide](docs/programs.md) |
| What is proved, what needs an owner decision and who provides it | [Launch checklist](docs/launch.md) |
| Record ownership, permissions, storage and retention | [Access matrix and data model](docs/architecture.md) |
| telebirr, CBE Birr and Chapa merchant requirements | [Payment evaluation and operations](docs/payments.md) |
| Design, assets, accessibility and performance checks | [Design and measurement](docs/design.md) |
| Vercel staging, workers, logs, activation and rollback | [Deployment runbook](docs/deployment.md) |
| Restore a verified order and its purchased file | [Backup and restore drill](docs/backup.md) |
| Prove background confirmation after a request has ended | [Queue and scheduler evidence](docs/queue-evidence.md) |
| Original schedule, dependencies and assumptions | [Milestones](MILESTONES.md) |

The project includes the [Laravel starter notice](docs/licenses/Laravel-MIT.md), [Buildr MIT notice](docs/licenses/Buildr-MIT.txt) and [bundled font licences](public/fonts/store). The owner supplied the BirrCart logo. The public catalog previews come from the actual printable files.
