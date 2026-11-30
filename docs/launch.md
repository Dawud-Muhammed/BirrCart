# Launch checklist

The working installation runs on the owner’s PC with the seeded Addis Ababa catalog and a private development mailbox. The customer checkout offers only configured live payment methods. Automated tests use isolated payment fixtures. GitHub holds the application on the development branch. The connected Vercel team is on Hobby. Public staging and production URLs, hosted recovery measurements and live payment settlement remain open.

## Acceptance evidence

| Acceptance | Observed locally | Outstanding for launch |
|---|---|---|
| Phone mixed purchase | One Studio Desk Pack, 540 ETB plus 85 ETB Bole delivery. After a single simulated payment, the buyer downloaded the PDF, the owner assigned the shipment, staff completed delivery and the receipt reflected the change. | Repeat on protected hosted staging, then complete an owner-approved live low-value order and match the ledger. |
| Storefront and accounts | English and Amharic browsing, search, categories, timed deals, private downloads, account registration and recovery. Representative client and SSR builds, role journeys and visual comparisons have dedicated gates. | Approve translations, actual content, products, photos, support contacts and privacy terms. Confirm account delivery through the production mail provider. |
| Payment safety | Provider fakes cover unavailability, mismatch and replay. A real local worker settled a synthetic callback after the HTTP process stopped. A real scheduler recovered a second order whose callback never arrived. | Supply approved merchant credentials, verify each wallet on hosted HTTPS, observe merchant-originated callbacks, reconciliation and settlement. [Payment evaluation](payments.md) · [Background evidence](queue-evidence.md) |
| Delivery and services | Tested coverage, fee quotes, stock races, assignment and reassignment, progress, failed attempts, service completion and separate digital access. | Confirm zones, addresses, SLA, stock, staff accounts, failure handling and who may cancel or record refunds. |
| Affiliate Program | Approved referral on the 540 ETB merchandise subtotal produced a 27 ETB commission at the demo rate after completion. Tests cover payout, refund adjustments and duplicate processing. | Approve and publish attribution, eligibility, rate, payout schedule and recovery terms. |
| Spin readiness | Server-side odds, eligibility, limits, expiry, one-use redemption and concurrent contention exercised with synthetic approval. | Owner reviews the applicable rules and actual prize list. Public activation is a separate setting. Spin is hidden in the local handover configuration. |
| Operations and recovery | Access-controlled reports and export, operational counters, failed-job queue, PostgreSQL dump/restore and authorized private-file recovery. [Restore results](backup.md) | Select staffed incident contact, retention, monitored backups, recovery targets and a hosted restore drill. |
| Accessibility and performance | Browser journeys, bilingual responsive layouts, keyboard focus, accessibility checks, lab performance and budgets are documented with their scope. [Measurement record](design.md) | Validate the deployed origin and collect real-user p75 LCP, INP and CLS after traffic exists. |
| Vercel | Local release containers served SSR, retained the cart across HTTP-container replacement, restricted S3 reads, processed work independently and restored the order and six objects into a second database and bucket. [Hosting runbook](deployment.md) | An eligible team, isolated backing services, HTTPS origin, operational proof and owner-controlled access are required. |

## Test record

On 30 November 2026, the full PHP suite passed 64 tests with 508 assertions on PostgreSQL. Two separate PostgreSQL sessions contested the same reward and exactly one redemption completed. The independent restore drill compared 11 tables and verified both authorized file bytes and a denial for another customer. The callback and real-clock scheduler observations are recorded with timestamps in the background evidence above.

All five local Chromium acceptance cases passed in a clean comparison, including the authenticated and guest sales journeys, independent courier and affiliate workspaces, and two cold-transfer budgets. Twelve stored reference screenshots cover the homepage, digital product and owner order on phone and desktop in both themes.

Larastan level 7, Pint, TypeScript, frontend lint and both Vite builds passed. Composer and npm reported zero known advisories for the installed dependency sets. The GitHub Actions workflow repeats the application checks using a separate PostgreSQL database, test mailbox and Chromium. It also runs the independent contention, restore and scheduler drills. Browser setup and visual comparisons are in `tests/Browser`.

The release commit `7ac43ca` passed every GitHub Actions step on Ubuntu 24.04 and PostgreSQL 16. The runner reproduced the five browser cases, including all screenshot comparisons. It received a callback at 09:28:29 Addis Ababa time and verified the independent order with no callback automatically at 09:30:00. The workflow used synthetic merchant responses. [Release acceptance run](https://github.com/Dawud-Muhammed/BirrCart/actions/runs/46366442205)

## Values and approvals

| Who supplies it | Value needed | What it enables |
|---|---|---|
| Business owner | Legal business name, approved bilingual copy, WhatsApp and Telegram destinations, categories, inventory, exact ETB prices and tax treatment, image rights, digital objects and bundles | Production catalog, support, privacy and correct checkout |
| Owner and operations lead | Serviceable neighborhoods, fee per zone, realistic delivery windows, courier identities, failed-attempt and return procedure | Accurate offers and auditable delivery |
| Owner and service lead | Per-package deliverable, turnaround, required brief and revision limit, closure criteria, cancellation and partial-fulfillment handling | Accurate service pages and customer promises |
| Owner and payments provider | Approved acquirer and currencies, KYC activation, fee agreement, eligible wallet methods, test and live credentials through provider settings, settlement and refund reviewer | Actual automatic confirmation, reconciliation, accounting and exception decisions |
| Owner and content lead | File licences, allowed versions and support period, guest recovery, refund/revocation rule and approved return procedure | Secure post-payment access and correct refunds |
| Owner and affiliate manager | Eligible products, attribution days, commission basis points, payout timing, transfer method and recovery policy | Commercial affiliate terms and payouts |
| Owner and qualified local reviewer | Reviewed promotion rules, actual rewards and odds, age/account rules, limits, expiry and the owner’s explicit activation | Public Spin & Win |
| Owner and hosting operator | A commercial Vercel team and budget, region and domain, private storage, PostgreSQL, sender, backups, retention and recovery targets, named access recipients | Protected staging, live monitoring, recovery and transfer of infrastructure access |

The owner already controls the GitHub repository. The local application credential was handed over through the desktop keyring. Provisioned hosted services will need their own owner invitations and a tested recovery path. Enter production secrets only in the providers’ secure settings.

The optional shopping assistant was omitted. The supplied scope defines WhatsApp and Telegram as customer-support destinations and contains no approved assistant knowledge base or assistant acceptance flow.
