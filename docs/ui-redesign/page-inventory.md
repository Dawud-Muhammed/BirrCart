# Screen and state inventory

Base revision `a4df4cc`. A screen family includes the routes and states in its row. The checkboxes track the final audit. The table lists each route family and its conditional UI. The [gallery register](galleries.md) names exactly which states received screenshots. The existing journeys exercise guest links, downloads, receipts, email recovery and fulfillment. Sitemaps, callbacks, CSV exports, file responses and redirects have no independent application screen.

| Migrated | Screen family | Routes and meaningful states |
|---|---|---|
| [x] | Home | `/` with scheduled pack, featured catalog, active deal, recommendations, published review, support destinations, public program enabled or gated, fallback when a placement is absent |
| [x] | Catalog | `/shop`, `/digital-products`, `/services` and `/search`; physical, digital, service and bundle filters, categories, sorting, matching results, no results, multiple pages |
| [x] | Item detail | `/products/{slug}`; available or sold out physical item, digital file preview and contents, service package, bundle contents and computed savings, active/expired offer, added-to-cart feedback |
| [x] | Cart | `/cart`; empty, mixed items, quantity change, removal and stock cap |
| [x] | Checkout | `/checkout`; guest/account, empty, mixed item, zone choice, fee quoted, outside coverage, service brief, reward code, manual-review instructions, simulated payment, no configured methods, validation and retained input |
| [x] | Customer order | `/orders/{reference}`; pending, verified, delayed, rejected, reviewed, processing, ready, delivered, cancelled or refunded, separate shipment/service status, authorized digital downloads, guest access via signed URL |
| [x] | Information | `/about`, `/contact`, `/privacy`, `/support`; configured and missing contact destination |
| [x] | Login and registration | `/login`, `/register`; normal, invalid input, passkey option |
| [x] | Recovery | `/forgot-password`, `/reset-password/{token}`, `/email/verify`; request sent, code/link return, failed validation |
| [x] | Authentication challenge | `/two-factor-challenge` with authenticator or recovery code, `/user/confirm-password` |
| [x] | Customer account | `/account` and its `/dashboard` redirect; empty/populated order history, purchased downloads, role-specific shortcuts |
| [x] | Account settings | `/settings/profile`, `/settings/security`, `/settings/appearance`; email verification and deletion confirmation, password change, MFA setup/recovery, passkey management, system/light/dark appearance |
| [x] | Affiliate | `/affiliate-program`; anonymous, application, pending, approved, suspended/rejected, referral link, empty/populated earnings. `/r/{code}` redirects. |
| [x] | Rewards | `/spin-and-win`; removed from navigation/404 when gated, guest view, eligible customer, outcome and code, consumed/expired reward, limit reached |
| [x] | Delivery | `/delivery`; empty and assigned, ready, out for delivery, failed attempt and reason, completed/reassigned removed |
| [x] | Owner overview and metrics | `/owner`, `/owner/operations`, `/owner/manage/reports`; aggregates, delivery counts, product/category/type/bundle/affiliate/promotion groups and CSV export |
| [x] | Owner orders | `/owner/orders` with search, review, pending and delivery filters; `/owner/orders/{reference}` with evidence, approval/rejection, reconciliation, cancellation/refund, services and courier assignment |
| [x] | Owner merchandise | `/owner/manage/products`, `bundles`, `promotions`, `files`, `zones`, `homepage`; tables, empty/search results, editor, inline errors, saved state, version conflict |
| [x] | Owner programs | `/owner/manage/affiliates`, `commissions`, `prizes`, `redemptions`, `settings`; review/settlement, prize odds and activation, outcomes, program and contact settings |
| [x] | Owner administration | `/owner/manage/staff`, `history`, `jobs`; staff grants/revocation, audit details, failed-job list and retry |
| [ ] | Server-rendered errors | 403 forbidden, 404 missing, 419 expired session, 429 rate limit, 500 server error, 503 maintenance. Each is a standalone Blade response with embedded CSS. |

The inline merchant editor opens inside the owner page. The separate profile deletion dialog and MFA setup controls also share their parent settings routes. The `/settings` redirect lands on the profile screen. The sitemap, robots document, callback, CSV and binary download have no application layout.


## Evidence for conditional states

| Kind of observation | Coverage |
|---|---|
| Real route captures | Public catalog and search, all four item types, empty and mixed carts, covered and out-of-area checkout, signed-in and guest receipts, pending/manual/verified payment, account forms and settings, affiliate and spin in guest and signed-in sessions, every owner section, and an assigned delivery. See the [68-screen index](galleries.md). |
| Transaction and keyboard checks | English and Amharic guest purchase, owner MFA and assignment, ready-to-deliver status, courier dispatch and completion, receipt state change and file entitlement. The separate English recovery journey opens a purchased PDF after verified registration and password reset. See the [browser tests](../../tests/Browser/) and [Amharic transaction](screens/amharic-journey/). |
| Conditional presentation fixtures | Eight compiled React cases cover zero stock, an expired offer, quantity cap, gated/guest spin, zero or multiple payment choices, and an invalid merchant editor. The browser intercepts the Inertia response locally with synthetic data and checks each case at all 12 configurations. See the [96 supplemental frames](screens/edge-states/matrix.json). |
| Server-rendered errors | A forbidden owner GET and a genuinely unmatched path provide the 403/404. The isolated Laravel test process renders the existing 419, 429, 500 and 503 Blade views. These four views were observed without disrupting the server. See [scope requests](backend-requests.md). |
| Remaining fixture limits | The inventory includes conditional states available to the application even when a distinct image was unavailable, including every refund/delayed/rejected combination, manual-review rejection details, expired referral/commission combinations and live device passkey errors. Product-specific, provider-generated and user-entered values depend on account data. |

A checked route family has migrated to the shared interface and passed the visual, responsive and automated checks documented for its captured states. The separate Blade error shell remains open for owner authorization. [Consistency audit](consistency-audit.md)
