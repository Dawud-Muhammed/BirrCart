# Owner guide to affiliate commissions and rewards

## Affiliate Program

Open **Owner → Program settings**. Select the eligible catalog types, commission in basis points (500 means 5%), attribution window and payout delay. Enable applications when the terms are ready. The public Affiliate Program page displays those settings. Approve individual applications from **Affiliate applications**. An approved applicant receives a personal referral link.

A referral visit sets an encrypted, first-party, HTTP-only cookie. The last approved link within the configured window wins. Checkout rechecks eligibility and excludes the affiliate’s own account or registered email. It snapshots the rate, eligible merchandise and payout delay. Discounts reduce the eligible merchandise proportionally. Delivery charges are excluded. Rounding is down to the nearest santim.

When payment is verified and all fulfillment components have completed, **Commission ledger** receives one pending entry. Review it, approve it and, once the payable date arrives, make the actual transfer through the approved payout process. Mark the commission paid with the unique transfer reference. Keep payout evidence in the owner’s restricted financial records. The application records a transfer made elsewhere. Approved, unpaid commissions are rejected after refunds or cancellations. A refund after payout creates one negative adjustment linked to the original paid commission. The owner settles that adjustment with the affiliate through the agreed recovery process. A customer can only see commissions on their own affiliate account and never receives buyer contacts.

## Spin & Win

1. Open **Reward prizes**. Enter English and Amharic labels. Choose a store discount, a discount on one unit of a specific product, or a no-prize outcome. Set the ETB value for discounts, the lifetime of the code and the probability in basis points. Active probabilities must add up to 10,000.
2. In **Program settings**, set a daily limit, lifetime limit, minimum account age and verified-email requirement. The calendar day follows Addis Ababa time.
3. Review the actual rewards, eligibility, odds and applicable Ethiopian promotional and consumer-protection rules with the owner. Record both approvals in the settings. The public enable switch controls discovery and access. Editing a prize clears reward approval and pauses public access. Existing awarded codes retain their terms.
4. A signed-in eligible customer spins free. Laravel draws the outcome using a cryptographically secure integer. Codes bind to a user, hold their original value and expiry, and redeem once when checkout creates an order. Retrying that same checkout preserves its original redemption. A cancelled order keeps the code consumed. Review individual outcomes and order references in **Reward redemptions**.

## Catalog and fulfillment

- Add a product in **Catalog & stock**. Enter a stable URL slug, both translations, category, price, stock, a public approved image URL or bundled image path, and the active flag. A distinct service package can be sold as its own catalog item. Set deliverables, turnaround, revisions and requirements in the item’s editable fields.
- Create a bundle as a catalog item and add units in **Bundle contents**. A quantity of zero removes a component. Use **Homepage content** to schedule the weekly pack and **Scheduled deals** for time-bounded prices. Schedule fields use Addis Ababa local time.
- In **Digital files**, select a digital product and upload a private file of up to 4 MiB with a buyer-facing filename. Replace a specific version to change future sales. Existing order entitlements keep their original version. For a new file format approval, verify the permitted upload list before accepting it from the content owner.
- Configure serviceable **Delivery areas** and their ETB fees. A courier first registers and verifies their email. Grant their delivery role in **Delivery staff**. Assign or reassign a verified order through **Orders & delivery**. Revoking a courier’s access clears active assignments. Review service briefs and progress in the same order workspace.
- **Sales reports** separates merchandise and delivery and shows original paid sales and full refunds. Item groupings use line prices before an order-level reward. Gross sales include later-refunded sales; refunds are displayed separately. Profit requires product cost data.
- **Failed jobs** shows a queue name and identifier. Investigate the operator log before retrying. **Activity history** records the merchant and changed values. Editing a stale catalog record requires refreshing the current version.

## Activation decisions

| Owner input | Where to set it | Acceptance affected |
|---|---|---|
| Eligible types, referral duration, commission rates and payout/recovery procedure | Program settings and payout operations | Correct attribution, release and recovery |
| Prize values, odds, eligibility and approval of rules and rewards | Reward prizes and Program settings | Public spin access and valid redemptions |
| Approved price, stock, files, images, translations, services and bundles | Catalog, Digital files, Bundle contents | Accurate product and order fulfillment |
| Delivery coverage, fees and staff list | Delivery areas and Delivery staff | Fee quotation and assigned delivery access |
| Verified support destinations | Program settings | Customer WhatsApp and Telegram navigation |

Local demo seeding configures example affiliate terms and prize rows. Spin defaults to hidden. The functional tests exercise an enabled synthetic configuration. Public activation depends on the owner’s documented review.

## Daily checks

Start in **Owner → Orders**. Open **Pending payment** or **Review** to investigate an attempt. Check the order reference, currency, amount and receiving account against the merchant’s independent ledger. Record the review basis and decision. For hosted automatic payment, a pending order can reconcile in the background. Follow [payment operations](payments.md) for missing confirmation, cancellation or a settled refund.

Open a verified physical order, assign a verified courier, then ask that courier to sign into **Delivery**. The courier marks it ready, out for delivery, delivered, or records a failed attempt with a reason. Use the failed or unassigned filter to recover a delivery. For a service, open the owner order to record work progress. A mixed order can display a downloadable file while a delivery or service is still in progress.

Use **Sales reports → Download sales report (CSV)** for a spreadsheet of aggregate sales. The last amount column uses integer santim, with 100 santim per ETB. Gross merchandise is after discounts and before refunds. Item and category groups use line-level prices before order-wide rewards. Delivery fees and their refunds are separate. No profit margin is calculated without cost data.

For an approved customer review, add a **review** placement in **Homepage content**. Enter the customer’s approved display attribution as the heading and the review as the body in each language. Set the publication window and activate it. The homepage shows this section only while an approved review is available.

Use **Owner → Operations** for aggregate checkout starts, placements, confirmation delay, missing downloads and delivery completions. Inspect **Failed jobs**, correct the cause, and retry a specific job. Repeated confirmations and notification deliveries are safe to retry. Record the resolution alongside the relevant order history.
