# Local callback and scheduler proof

Run the proof from BirrCart against a local PostgreSQL test server. The connection role must be able to create a temporary database. The command uses curl, the project's installed PHP and Composer dependencies. The application environment must be `testing`, and the starting database name must contain `_test`.

```sh
APP_ENV=testing DB_DATABASE=birrcart_test php tests/Operations/QueueProof.php
```

The script creates a randomly named database and two synthetic digital orders. It sends one HTTP GET to the real Laravel callback route using a loopback server. After curl receives HTTP 204, the script checks for a persisted database job and zero entitlements, then stops the HTTP server. Only then does it start a separate Laravel database worker. The worker calls the same Chapa verification service used by production with a deterministic test response at the HTTP-client boundary. It checks the requested URL, method and dummy merchant authorization and rejects unexpected outbound requests.

The second order never receives a callback. After observing that it is still unpaid, the script starts the application's real `php artisan schedule:work` process. The regular five-minute reconciliation schedule queries due attempts and dispatches the second verification job. The observer polls only PostgreSQL. It checks that there are two verified orders, two entitlements, two verified-payment inbox entries and zero failed jobs. A run can take up to about six minutes depending on the starting minute. The script stops its processes and removes its fixture, temporary database and synthetic response file on normal completion or error.

This demonstrates local durable work using separate OS processes and an actual clock tick. The provider responses are simulated. Hosted scheduler execution, persistent storage, callback delivery from the merchant and verified live settlement require deployment-side evidence.

## Observed result

On 30 November 2026, Addis Ababa time, curl received HTTP 204 at **08:57:11.495**. PostgreSQL contained **one queued job and zero entitlements** after the HTTP process returned. The standalone worker confirmed the first order at **08:57:12.528**. The scheduler started at **08:57:12.529**. The order with the missing callback was still pending at that instant. At **09:00:03.198**, after the next real five-minute schedule boundary, the second order was verified. The isolated database finished with **two verified orders, two entitlements, two payment inbox entries and zero failed jobs**. The test-mode key also failed the live-credential gate.
