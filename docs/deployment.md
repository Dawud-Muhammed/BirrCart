# Deploying BirrCart on Vercel

## Account and architecture

On 30 November 2026 the connected team `dawud4` was on Hobby. The project listing contained no BirrCart deployment. BirrCart is a commercial store. Hobby is restricted to personal, non-commercial use. An owner-provided commercial team or an approved upgrade is required before deployment. Pro lists a US$20 monthly platform fee with US$20 in usage credit. Two continuously provisioned daemons, HTTP traffic, additional seats, managed PostgreSQL, object storage, mail and backups can add cost. Review region, price, included usage and spend alerts with the owner before provisioning. [Vercel terms](https://vercel.com/legal/terms) · [Pro pricing](https://vercel.com/docs/plans/pro) · [Daemon quotas](https://vercel.com/docs/daemons/limits#default-quotas)

`Dockerfile.vercel` selects the beta Container runtime. The HTTP image includes FrankenPHP, the Laravel application, built client assets and a bundled Node Inertia renderer. `deploy/run web` starts SSR on loopback, waits for its health endpoint and starts the HTTP listener on `PORT` (default 80). If either process exits, the instance exits. PostgreSQL holds orders, jobs, encrypted sessions, cache and scheduler locks. The S3-compatible private bucket holds purchased files. Only temporary runtime files use `/tmp`. [Container runtime](https://vercel.com/docs/functions/runtimes/container)

`vercel.json` sets the initial HTTP and daemon region to Frankfurt (`fra1`). Each daemon uses the same image definition and a separate process. Each requests 1 GiB. Running both for 30 days consumes 1,440 GiB-hours before HTTP usage. The Hobby allowance is 420 GB-hours per month. One runs `php artisan queue:work database` with a 60-second timeout, five attempts by default and a three-second idle sleep. The other runs `php artisan schedule:work`. Check job-specific retry limits in `app/Jobs` and keep the queue retry interval longer than the worker timeout. The five-minute scheduler reconciles pending payments and repairs missed inbox dispatches with PostgreSQL-backed overlap locks. Vercel runs these daemons only on a project's active Production deployment. Use separate Vercel **staging** and **live** projects so that staging's Production target runs the daemons with `APP_ENV=staging` and synthetic data. [Vercel Daemons](https://vercel.com/docs/daemons)

## Provision an environment

1. Invite the owner to the commercial Vercel team, the PostgreSQL project and the private object store with recovery access. Keep staging and production databases, buckets, merchant accounts, application keys and mail credentials separate. Choose managed PostgreSQL near the compute region with TLS, an appropriate connection limit and point-in-time recovery. Enable object versioning and backups. Confirm the target bucket rejects anonymous reads. Match the bucket configuration to the client's private-ACL writes, or use an S3-compatible provider that supports them.
2. In each project's **Production** environment settings, use a stable HTTPS `APP_URL`, `APP_ENV=staging` or `production`, `APP_DEBUG=false`, `TRUST_VERCEL_PROXY=true`, a unique stable `APP_KEY`, `DB_CONNECTION=pgsql` and the provider's TLS connection string as `DB_URL`. Generate the Laravel key once with `php artisan key:generate --show` in a private terminal. Preserve it in the owner's secret manager for restores. Use `SESSION_DRIVER=database`, `SESSION_ENCRYPT=true`, `SESSION_SECURE_COOKIE=true`, `QUEUE_CONNECTION=database`, `CACHE_STORE=database`, `LOG_CHANNEL=stderr` and `LOG_LEVEL=warning`. Limit proxy trust to deployments reached through Vercel's proxy.
3. Configure `FILESYSTEM_DISK=s3`, `AWS_BUCKET`, `AWS_DEFAULT_REGION`, `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`. For a compatible endpoint supply `AWS_ENDPOINT` and the provider's `AWS_USE_PATH_STYLE_ENDPOINT` value. Restrict the application credential to the target bucket. Configure separate authenticated SMTP, TLS and an approved sender using the `MAIL_*` values in the example environment. Enter credentials as secrets through project settings. Avoid putting values in Git, deployment logs or client-side `VITE_*` variables.
4. Set `STORE_INDEXABLE=false` for staging. Enable `COMMERCE_SANDBOX_ENABLED=true` there for simulated payments. Set it to false in production and configure approved methods, contacts, policies and business inventory separately. The owner enables public indexing only after validating the live origin and catalog. [Merchant setup](payments.md)
5. Link a clean checkout of the exact tested commit to the intended project, with the team slug and project name selected by the owner. Use a separate checkout for the other environment. Confirm dashboard Git production-branch settings match the intended release process before connecting auto-deploy. A project imported from Git may start a deployment as soon as it is connected.

```sh
vercel link --scope "$VERCEL_TEAM" --project "$VERCEL_PROJECT"
docker build --platform linux/amd64 -f Dockerfile.vercel -t birrcart-release .
```

6. Run migrations **once from a trusted operator environment** with network access to the selected database, the correct release image and a private environment file supplied by the operator. For the initial database use a single migration process. Future releases should use backward-compatible migrations and retain a tested rollback target. The web and daemon startup commands never migrate. Seed only an empty synthetic staging database. Both the database and bucket must already exist for the staging seed.

```sh
docker run --rm --env-file "$RELEASE_ENV_FILE" birrcart-release /app/deploy/run php artisan migrate --force
# Dedicated synthetic staging environment only
docker run --rm --env-file "$RELEASE_ENV_FILE" birrcart-release /app/deploy/run php artisan db:seed --force
```

7. Deploy the staging project, then inspect its build and release. Record the commit, migration version, deployment ID and stable HTTPS origin. Complete the checks below on the stable origin with access to the staging database before repeating the release on the live project. Use only owner-approved content on the live project. [Vercel CLI deploy](https://vercel.com/docs/cli/deploy)

```sh
vercel deploy --prod --scope "$VERCEL_TEAM"
vercel inspect "$DEPLOYMENT_URL" --scope "$VERCEL_TEAM"
curl --fail --silent --show-error "$APP_URL/up" -o /dev/null
```

## Hosted acceptance

- Fetch the raw product HTML and inspect its heading, canonical URL, metadata and first client asset. Check staging noindex, signed-in routes, encrypted secure cookies and the mixed-cart receipt. Replace the web instance or release the same commit and verify the original browser retains its cart and subsequent receipt. Read the same test cache key from a separate instance.
- Purchase a mixed order with the approved merchant's test credentials. Record the callback status, queued job after the response, authenticated status query, one verified payment and one entitlement with the expected digest. Test anonymous object access, a different buyer and an expired download link. Current owner uploads accept 4 MiB files, within Vercel's default 4.5 MB request limit. Verify an upload near that limit and the streamed download on the actual target. [Function limits](https://vercel.com/docs/functions/limitations)
- In staging, arrange a successful provider test payment with a withheld callback. Observe a real scheduled reconciliation and independent worker run without another buyer request. Inspect both daemon instance counts, failed jobs, queue latency and sanitized HTTP/daemon logs. Replaying the callback should leave one payment, entitlement and notification. If deployment protection is enabled, arrange narrowly scoped provider callback access on the fixed staging origin before the test.
- Run the managed backup and private-bucket recovery drill, restore into a separate environment and record counts, checksums, denial of a second account and elapsed recovery time. Record SMTP confirmation and account recovery with the approved sender. Record a low-value live settlement for each owner-approved method before advertising it. [Recovery procedure](backup.md) · [Local queue evidence](queue-evidence.md)

## Roll back

1. Identify the prior verified production URL in the **same** project and confirm it reads the current schema and queued payloads. Record active deployment, queue depth, outstanding payment references and the last good database and object recovery points in the restricted operations log.
2. Run the rollback from that project's linked checkout. Vercel moves traffic and rolls out the target deployment's daemon definitions. Check the CLI status, both daemon logs and active instance overrides. Verify HTTP, session, private download and an outstanding test payment. [Vercel rollback](https://vercel.com/docs/cli/rollback) · [Daemon rollout](https://vercel.com/docs/daemons)

```sh
vercel rollback "$KNOWN_GOOD_DEPLOYMENT_URL" --scope "$VERCEL_TEAM"
vercel rollback status --scope "$VERCEL_TEAM"
```

3. Deployment rollback leaves PostgreSQL, bucket contents and provider settlements at their current state. For incompatible data, suspend writes and workers, restore into an isolated environment and reconcile intervening orders and settlements before a cutover. Use an explicit promotion when resuming automatic production releases after a rollback. [Recovery procedure](backup.md) · [Instant rollback](https://vercel.com/docs/instant-rollback)

## Repeating the local container setup

Build the release image with the command above. Use a dedicated Docker network, database, bucket and local disposable secret files with owner-only permissions. Create three environment files outside the checkout with unique generated credentials.

| File | Required values |
| --- | --- |
| `pg.env` | `POSTGRES_DB=birrcart`, `POSTGRES_USER=birrcart`, a generated `POSTGRES_PASSWORD` |
| `objects.env` | Locally generated `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`, `S3_BUCKET=birrcart-private` |
| `app.env` | `APP_ENV=local`, `APP_KEY`, `APP_URL=http://127.0.0.1:8047`, `PORT=8080`, `DB_CONNECTION=pgsql`, `DB_HOST=birrcart-pg`, database name, username and matching password, `FILESYSTEM_DISK=s3`, the same S3 credentials, `AWS_BUCKET=birrcart-private`, `AWS_DEFAULT_REGION=us-east-1`, `AWS_ENDPOINT=http://birrcart-objects:8333`, `AWS_USE_PATH_STYLE_ENDPOINT=true`, `SESSION_SECURE_COOKIE=false`, `COMMERCE_SANDBOX_ENABLED=true`, `MAIL_MAILER=array`, `STORE_INDEXABLE=false` |

Set `FIXTURE_ENV_DIR` to the directory containing the files and run these Bash commands. Let PostgreSQL and the object service finish initializing before starting the migration.

```bash
docker network create birrcart-rehearsal
docker run -d --name birrcart-pg --network birrcart-rehearsal --env-file "$FIXTURE_ENV_DIR/pg.env" postgres@sha256:0115267ab5a509022df9319c77be365cef335adb71556c75f60f5360ee247e71
docker run -d --name birrcart-objects --network birrcart-rehearsal --env-file "$FIXTURE_ENV_DIR/objects.env" chrislusf/seaweedfs@sha256:7ca46aeae2f223b37e5d91593c17ab37738eec6df6ab69b48a0487f7643342b9 mini -dir=/data

app_flags=(--network birrcart-rehearsal --env-file "$FIXTURE_ENV_DIR/app.env" --read-only --tmpfs /tmp)
docker run --rm "${app_flags[@]}" birrcart-release /app/deploy/run php artisan migrate --seed --force
docker run -d --name birrcart-web -p 127.0.0.1:8047:8080 "${app_flags[@]}" birrcart-release
docker run -d --name birrcart-queue --memory 1g "${app_flags[@]}" birrcart-release /app/deploy/run queue
docker run -d --name birrcart-scheduler --memory 1g "${app_flags[@]}" birrcart-release /app/deploy/run scheduler
curl --fail --silent --show-error http://127.0.0.1:8047/up -o /dev/null
```

Visit the Studio Desk Pack on a phone-sized browser. Add it to the cart. Recreate just the web container with the exact same command, open checkout in the same browser, select Bole, place the order and use the labeled payment simulation. Download Weekly Planner.pdf and compare it with `database/demo/weekly-planner.pdf`. The queue and recovery drills above document deeper checks.

## Local container rehearsal on 30 November 2026

A rootless Linux amd64 engine built the locked dependencies and client and SSR bundles in the multi-stage Dockerfile. FrankenPHP reported PHP 8.5.13, Node reported 24.22.3 and Artisan reported Laravel 13.44.1. The application, worker and scheduler ran with read-only application files and a temporary writable `/tmp`. A separate PostgreSQL 18 container and SeaweedFS S3 endpoint served the fixtures. Migrations and both staging seeders succeeded. The configuration also passed validation against Vercel's published JSON schema. [Project schema](https://openapi.vercel.sh/vercel.json)

- The health endpoint returned HTTP 200. A raw request to `/products/studio-desk-pack` returned the rendered heading “The Studio Desk Pack”, an absolute canonical URL, the product's sharing image and a noindex response header.
- The separate queue process ran under a 1 GiB limit. PostgreSQL contained one job and zero inbox entries at 06:20:26 UTC. At 06:20:31 UTC it contained zero jobs and one published inbox entry. The queue process also read a database cache value written by the web container. An anonymous GET to an existing private sample object returned HTTP 403.
- A 390 × 844 Chromium session added the Studio Desk Pack. The original web container was removed. A fresh release container on the same origin loaded the original cart from PostgreSQL, quoted Bole delivery at 85 ETB and accepted the 625 ETB mixed order. After simulated confirmation, the signed buyer download returned the original PDF with SHA-256 `85743af02c58f2c2b2f761a50dcc6cbd4c94f41782255122c15b4478173f6a64`. A separate browser using the same signed download URL was denied.
- The test removed the single synthetic account inbox entry at 06:20:32 UTC. It was still absent at 06:24:34. At 06:25:01 the scheduler ran both reconciliation and inbox repair without browser activity. The independent release worker completed the repair job at 06:25:03. At 06:25:05 the database contained one repaired inbox entry, zero queued jobs and zero failures. The worker and scheduler each operated within a 1 GiB container limit. [Independent missing-payment callback test](queue-evidence.md)
- A PostgreSQL custom-format dump was restored to an independent database. The six private S3 objects were transferred to a second private bucket in the local S3 service and independently re-read. Every SHA-256 matched. The restored database contained the 625 ETB verified order and its S3 entitlement. This was an isolated fixture with a second bucket on the same machine. [Coordinated recovery procedure](backup.md)

The above measurements used the local engine. Vercel edge TLS, deployed log retention, provider delivery to a public callback, live merchant settlement, managed PostgreSQL point-in-time recovery, bucket version retention and paid-service capacity require evidence from the owner's configured services.
