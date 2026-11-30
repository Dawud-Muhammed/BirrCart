# Screen and state inventory

Base revision `a4df4cc`. A screen family includes the routes and states in its row. The checkboxes track the final audit. A server redirect, file response, password reset email, callback or CSV does not present a separate HTML screen. Those transitions are verified by the existing acceptance journeys.

| Migrated | Screen family | Routes and meaningful states |
|---|---|---|
| [ ] | Home | `/` with scheduled pack, featured catalog, active deal, recommendations, published review, support destinations, public program enabled or gated, fallback when a placement is absent |
| [ ] | Catalog | `/shop`, `/digital-products`, `/services` and `/search`; physical, digital, service and bundle filters, categories, sorting, matching results, no results, multiple pages |
| [ ] | Item detail | `/products/{slug}`; available or sold out physical item, digital file preview and contents, service package, bundle contents and computed savings, active/expired offer, added-to-cart feedback |
| [ ] | Cart | `/cart`; empty, mixed items, quantity change, removal and stock cap |
| [ ] | Checkout | `/checkout`; guest/account, empty, mixed item, zone choice, fee quoted, outside coverage, service brief, reward code, manual-review instructions, simulated payment, no configured methods, validation and retained input |
| [ ] | Customer order | `/orders/{reference}`; pending, verified, delayed, rejected, reviewed, processing, ready, delivered, cancelled or refunded, separate shipment/service status, authorized digital downloads, guest access via signed URL |
| [ ] | Information | `/about`, `/contact`, `/privacy`, `/support`; configured and missing contact destination |
| [ ] | Login and registration | `/login`, `/register`; normal, invalid input, passkey option |
| [ ] | Recovery | `/forgot-password`, `/reset-password/{token}`, `/email/verify`; request sent, code/link return, failed validation |
| [ ] | Authentication challenge | `/two-factor-challenge` with authenticator or recovery code, `/user/confirm-password` |
| [ ] | Customer account | `/account` and its `/dashboard` redirect; empty/populated order history, purchased downloads, role-specific shortcuts |
| [ ] | Account settings | `/settings/profile`, `/settings/security`, `/settings/appearance`; email verification and deletion confirmation, password change, MFA setup/recovery, passkey management, system/light/dark appearance |
| [ ] | Affiliate | `/affiliate-program`; anonymous, application, pending, approved, suspended/rejected, referral link, empty/populated earnings. `/r/{code}` redirects. |
| [ ] | Rewards | `/spin-and-win`; removed from navigation/404 when gated, guest view, eligible customer, outcome and code, consumed/expired reward, limit reached |
| [ ] | Delivery | `/delivery`; empty and assigned, ready, out for delivery, failed attempt and reason, completed/reassigned removed |
| [ ] | Owner overview and metrics | `/owner`, `/owner/operations`, `/owner/manage/reports`; aggregates, delivery counts, product/category/type/bundle/affiliate/promotion groups and CSV export |
| [ ] | Owner orders | `/owner/orders` with search, review, pending and delivery filters; `/owner/orders/{reference}` with evidence, approval/rejection, reconciliation, cancellation/refund, services and courier assignment |
| [ ] | Owner merchandise | `/owner/manage/products`, `bundles`, `promotions`, `files`, `zones`, `homepage`; tables, empty/search results, editor, inline errors, saved state, version conflict |
| [ ] | Owner programs | `/owner/manage/affiliates`, `commissions`, `prizes`, `redemptions`, `settings`; review/settlement, prize odds and activation, outcomes, program and contact settings |
| [ ] | Owner administration | `/owner/manage/staff`, `history`, `jobs`; staff grants/revocation, audit details, failed-job list and retry |
| [ ] | Server-rendered errors | 403 forbidden, 404 missing, 419 expired session, 429 rate limit, 500 server error, 503 maintenance. Each is a standalone Blade response with embedded CSS. |

The modal editor on merchant management pages is a component imported by the owner screen. It has no independent route. The `/settings` redirect lands on the profile screen. The sitemap, robots document, callback, CSV and binary download have no application layout.
