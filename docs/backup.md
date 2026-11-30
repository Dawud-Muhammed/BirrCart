# Database and private-file recovery

The automated drill uses a PostgreSQL test server and two randomly named, temporary databases. It creates synthetic stock, a private object, a mixed order, a sandbox payment, queued notifications and an active entitlement. It dumps the source using PostgreSQL custom format, archives the private directory, restores both to separate empty destinations and verifies the resulting application state. Both temporary databases and archives are removed at the end.

Run from BirrCart with PHP, Composer dependencies, PostgreSQL client utilities and tar installed. The database role used for this local drill needs permission to create and drop its temporary databases. Use a test database whose name contains `_test`; the script reads the project’s existing connection settings.

```sh
APP_ENV=testing DB_DATABASE=birrcart_test php tests/Recovery/RestoreDrill.php
```

## Recorded local result

On 30 November 2026 the local PostgreSQL drill passed. Counts matched across 11 tables, including one order, two order lines, one entitlement and two queued jobs. The recovered order retained its verified 395.00 ETB total, one reserved physical unit and pending shipment. The buyer’s recovered file passed SHA-256 verification through the download controller. A different customer was denied. Elapsed time through verification was 3.31 seconds for this synthetic fixture. This run used a local private filesystem.

## Hosted operations

1. The owner and hosting operator agree retention, recovery-point and recovery-time targets, approved storage location, who may restore data and when to perform restore drills. Record these against the chosen production services.
2. Enable the PostgreSQL provider’s encrypted backups and point-in-time recovery and configure equivalent versioning, encryption and restricted backup access on the private object bucket. Preserve historical object versions referenced by purchases. Store the application encryption key and merchant credentials separately in the approved secret manager.
3. Quiesce checkout, callbacks, workers, uploads and catalog changes for a coordinated manual snapshot, or use a documented provider snapshot boundary and immutable object versions. Record the database restore point, object versions/checksums, schema version, application commit and UTC timestamp. Never put a database dump, object archive or secrets in this repository.
4. Restore into a separate private database and separate bucket. Point a staging instance at those restored resources. Disable external payment creation, notifications and scheduled work while inspecting the restore. Compare counts for the commerce tables and validate balances, reserved stock, commissions, payouts and file version references. Verify the signed download flow with an entitled test account and denial with a different account.
5. Confirm pending callbacks with the provider, verify queue deduplication and review transaction status before enabling external actions. If recovery is accepted, switch using the deployment runbook and retain the previous environment until the owner signs off. Restore access, worker scheduling and monitoring deliberately.

Hosted PostgreSQL point-in-time recovery, off-site credentials, bucket version restoration, retention targets and a timed production-scale drill require evidence from the owner’s chosen hosting and storage accounts.
