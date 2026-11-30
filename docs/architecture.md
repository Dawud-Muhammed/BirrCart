# Access, data and retention

Laravel owns identity, pricing, checkout, stock and the payment and fulfillment state machines. React receives typed Inertia props. PostgreSQL owns durable records including sessions, cache locks, the job queue and failed jobs. Public images have separate paths from purchased files.

## Who can see or change a record

| Record or action | Guest | Signed-in customer | Affiliate | Delivery staff | Owner with session MFA |
|---|---|---|---|---|---|
| Visible catalog, prices and support | Read | Read | Read | Read | Edit catalog, content, availability and settings in owner workspace |
| Checkout, receipt and purchased files | Own guest order in its session or via signed recovery link | Own orders and active entitlements | Same buyer access | Same buyer access | Inspect orders in the owner workspace and manage private source files |
| Profile, verification, security and account history | Register or recover via email | Own only | Own only | Own only | Own login and security settings |
| Shipment contact and address | Own order | Own order | Own order | Current assignment only, through the delivery workspace | Assign, reassign and inspect history |
| Payment review, refunds and service fulfillment | Submit supporting reference on own eligible order | Same | Same | Same | Verify eligible evidence, record decisions and update service progress |
| Referral account and commissions | Follow an approved link | Apply and see own status | Own ledger and referral link, with buyer details omitted | Same application rules | Decide applications, configure terms and record settlements |
| Spin and reward | View only when activated | Draw under eligibility rules, redeem own code once | Same | Same | Configure prizes, eligibility, approvals and inspect redemptions |
| Reports, CSV export, operations and failed jobs | Restricted | Restricted | Restricted | Restricted | Aggregate reports, retry failed jobs and inspect audit history |

Affiliate approval is independent of the login role. A courier role grants no other buyer’s receipt or file access. Reassigning or revoking a courier removes the previous assignment on subsequent requests. Owner routes require confirmed MFA and a challenge bound to the current session. Application role grants and hosting/database access are separate controls.

## Durable records

| Records | Relationship and invariant |
|---|---|
| `users`, passkeys, recovery tokens, `sessions` | User identity, role and second-factor configuration. Passwords are hashed. Session payload encryption is enabled in the supplied configuration. |
| `products`, `bundle_items`, `promotions`, `homepage_sections` | Stable slugs, item type, price and stock. Bundles reference standalone items. The catalog selects active products and offers inside their scheduled window. Search filters PostgreSQL directly and uses shareable query parameters. |
| `orders`, `order_lines`, `reserved_stock`, `delivery_zones` | A unique checkout token identifies one order. Prices, quantities, contents, discounts and fee are captured at purchase in integer santim. Checkout locks stock and recomputes totals before reserving inventory. |
| `payment_attempts`, `order_events` | A merchant-generated reference belongs to a single order. The provider/mode/transaction reference combination is unique. Reviewer, evidence, decision and timestamps live with the attempt or event. |
| `digital_files`, `order_files`, `entitlements` | A purchase snapshots a versioned private object. Successful settlement creates at most one entitlement per order/file. Download requires the right buyer, a current signature and an active entitlement. |
| `shipments`, `service_orders` | One shipment per order and service work per ordered service product. Independent transitions preserve progress while other components remain open. |
| `affiliates`, `referrals`, `commissions`, `commission_adjustments` | One attribution per order and one commission per referral. A later refund can add one traceable reversal against a paid commission. |
| `program_settings`, `prizes`, `spins` | Owner approval and the active probability distribution gate public draws. Issued rewards bind the amount, expiry and account. A checkout consumes the code under a database lock. |
| `order_updates`, `checkout_visits`, `management_history` | An inbox item uses its source event as its key. Conversion counts use a checkout token and timestamps. Owner changes retain the actor and record history. |

The migrations in `database/migrations` define foreign keys, unique constraints and indexes. A hosted install needs persistent PostgreSQL and private object storage, plus the stable Laravel encryption key used by that environment. The HTTP container's scratch space cannot serve as the backup for purchased files.

## Retention and recovery

Checkout-visit telemetry expires on a daily schedule after 35 days. The operations page calculates 30-day checkout starts, resulting orders, confirmation delay, missing-file events and completed deliveries. It exposes aggregate counts and durations. Sales exports also omit buyer names, addresses, emails and payment references.

On account closure Laravel anonymizes profile identity, invalidates credentials and sessions, suspends affiliate access, and releases outstanding courier assignments. Existing orders retain purchase-time contact details and accounting evidence. The owner must choose a retention period for those records and backups, a support contact for deletion requests and an authorized deletion procedure before collecting real customer data. Transfer ownership before deactivating an owner account.

See [payment retries](payments.md), [queue replay evidence](queue-evidence.md) and the [backup procedure](backup.md) for recovery across these boundaries.
