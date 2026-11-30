# BirrCart interface redesign

This report records the preceding design at `26e70f2`. The current storefront uses the supplied BirrCart logo, Google Sans and previews from the printable files. [Current storefront](../design.md)

BirrCart’s storefront now opens with the scheduled Studio Desk Pack, its configured price, a locally hosted studio photograph and a separate link to the product preview. Shoppers can move from a shelf to a product, build a mixed order, check delivery coverage and return to a receipt in the same bilingual shell. The owner sees the payment and the next fulfillment action together. The courier sees the assigned delivery and its available actions.

## Compare the screens

| Page | Before | After |
|---|---|---|
| Weekly offer on a phone | [Before](screens/before/home-390-light.webp) | [After](screens/after/key-pages/home-en-light-390.webp) |
| Weekly Planner download | [Before](screens/before/digital-390-light.webp) | [After](screens/after/key-pages/digital-detail-en-light-390.webp) |
| Owner order in dark mode | [Before](screens/before/owner-order-1440-dark.webp) | [After](screens/after/key-pages/owner-order-en-dark-1440.webp) |

The [before and after gallery index](galleries.md) pairs every route across sizes, languages and themes. The [phase comparisons](screens/phases/) use the same synthetic records. The gallery rows run from English light and dark to Amharic light and dark. The columns show 390, 768 and 1440 CSS pixels. The [acceptance snapshots](../../tests/Browser/store.spec.ts-snapshots/) preserve individual captures of the three representative pages.

## Branch and acceptance

Base `development` at `a4df4cc`. The work is on [ui/redesign](https://github.com/Dawud-Muhammed/BirrCart/tree/ui/redesign). The [full change summary](scope-stat.txt) is the Git diff statistic against the development base. Backend code, existing backend tests, translation contracts, dependencies and deployment configuration have zero changes.

| Phase | Pushed revision |
|---|---|
| Audit and baseline measurements | [3206709](https://github.com/Dawud-Muhammed/BirrCart/commit/3206709), [96ab3c3](https://github.com/Dawud-Muhammed/BirrCart/commit/96ab3c3) |
| Foundations, home, product and owner order | [63149fa](https://github.com/Dawud-Muhammed/BirrCart/commit/63149fa) |
| Discovery | [ce722d6](https://github.com/Dawud-Muhammed/BirrCart/commit/ce722d6) |
| Purchase and fulfillment | [a75478a](https://github.com/Dawud-Muhammed/BirrCart/commit/a75478a) |
| Accounts and programs | [9b38abb](https://github.com/Dawud-Muhammed/BirrCart/commit/9b38abb) |
| Owner and courier operations | [ba2abe6](https://github.com/Dawud-Muhammed/BirrCart/commit/ba2abe6) |
| Motion | [f5379bb](https://github.com/Dawud-Muhammed/BirrCart/commit/f5379bb) |
| Audit and polish | [a16bcf4](https://github.com/Dawud-Muhammed/BirrCart/commit/a16bcf4), [acceptance run](https://github.com/Dawud-Muhammed/BirrCart/actions/runs/46382896871) |

Final local gates passed with 64 Pest tests and 508 assertions, PHPStan level 7, Pint, TypeScript, frontend lint, client and SSR builds and seven Playwright tests. The suite compares 24 phone and desktop snapshots in both languages and themes.

The customer, guest, owner and courier browser journeys use the existing test payment flow. They exercise an order with a physical item and a download, pending and confirmed payment, the purchased file, payment inspection, delivery assignment and delivery updates. A separate set of 96 front-end cases covers stock caps, expired offers, program gating, hidden payment methods and editor validation using synthetic responses. [Additional state coverage](edge-state-audit.md)

The same suite tests verified email and recovery, first-rendered HTML, browser keyboard navigation, layout, transfers, token enforcement and the representative visual snapshots. [Test sources](../../tests/Browser/) · [Branch CI](https://github.com/Dawud-Muhammed/BirrCart/actions?query=branch%3Aui%2Fredesign)

## Accessibility and consistency

The final capture contains 816 views of 68 distinct route/state entries. The audit found no document overflow or automated violations in 272 mobile axe scans. The six standalone error responses retain their 20-pixel return link. The [migration inventory](page-inventory.md) and [consistency audit](consistency-audit.md) record coverage and outstanding exceptions. Keyboard checks include the skip link, mobile dialog focus return, category scrolling, cart and checkout. Desktop Chrome’s actual tab zoom passed 30 samples at 100%, 200% and 400%. Orca reached the Home and Weekly Planner headings and purchase actions in English and Amharic. Eight hundred and thirty-four visible text nodes were sampled on ten routes. Focus, field borders, placeholders, status colors and destructive actions were checked separately in both themes. [Color contrast](contrast.md) · [Orca transcript excerpts](screens/after/orca-spoken.md) · [Zoom results](screens/after/zoom.json)

Review fixes included catalog field boundaries, a too-narrow account checkbox, destructive-warning contrast, short standalone link targets, focus on partially visible categories and an overflow container that stopped shop-card motion before the image entered view.

## Measured results

Chromium ran three loads per page and cache condition on a 390 × 844 viewport with 4× CPU slowdown, 120 ms added latency and 1.6 Mbit/s downstream. Text assets were gzipped. Each cell compares the development baseline with the final branch. LCP, transferred bytes and the slowest interaction in the menu-opening sample are reported as medians. CLS is the largest of the three samples. This menu sample is a laboratory observation. A production 75th-percentile INP requires field traffic.

| Page and cache | LCP in seconds | Menu interaction in ms | CLS | Total transferred bytes | Transferred JS bytes |
|---|---:|---:|---:|---:|---:|
| Home, cold | 1.324 → 1.536 | 120 → 104 | 0.0093 → 0.0737 | 404,450 → 439,189 | 166,266 → 168,972 |
| Weekly Planner, cold | 1.176 → 1.272 | 120 → 104 | 0.000662 → 0.000016 | 337,265 → 356,076 | 165,371 → 168,360 |
| Home, warm | 0.272 → 0.268 | 160 → 128 | 0.0000 → 0.0000 | 6,535 → 6,557 | 0 → 0 |
| Weekly Planner, warm | 0.248 → 0.244 | 120 → 104 | 0.0000 → 0.0000 | 3,893 → 4,050 | 0 → 0 |

Cold transfer increased by 34,739 bytes on Home and 18,811 bytes on Weekly Planner. The larger display face, semantic styles and responsive editorial media are the new asset costs. Transferred JavaScript grew by 2,706 and 2,989 bytes respectively for the shared shell, discovery controls and feedback. Home’s largest observed CLS rose to 0.0737 and stayed inside the requested 0.1 budget. Product photography uses locally sized files and the hero image receives fetch priority. Both representative routes continue to pass their existing transfer and request-count gates. [Baseline samples](screens/before/mobile-metrics.json) · [Final samples](screens/after/mobile-metrics.json) · [Accessibility and performance checks](accessibility-performance.md)

## Design and dependencies

The three local references informed the layout, navigation and product hierarchy. The additional Sandhill Studio product reference informed the large isolated product image and adjacent purchase information. BirrCart uses its own wordmark and type, original catalog content and a licensed photograph. No new npm package or animation library was needed. Bricolage Grotesque adds a 41,344-byte local display face. The hero has AVIF and WebP candidates. Motion uses CSS feature checks and reduced-motion preferences with a small React count-change indicator. [System](system.md) · [Asset sources and font licenses](asset-licenses.md) · [Discovery verification](discovery-checks.md)

## Scope exceptions and owner decisions

The 403, 404, 419, 429, 500 and 503 responses use standalone Blade templates with embedded styles. They are included in the visual audit and remain open in the migration inventory. Changing their shell requires separate permission to edit the views. An unmatched Amharic route returns an English 404 before React mounts. The product photograph provides editorial context for the sample pack. The owner can replace sample artwork with photos of the stocked items through the existing catalog. A native Amharic reviewer still needs to sign off the copy and assistive-technology pronunciation. Customer-entered names, merchant content, legal text and provider-supplied messages preserve their original meaning. [Scope requests](backend-requests.md) · [Translation review register](translation-review.md)

A supplemental service check accidentally migrated 34 test tables into the local PostgreSQL maintenance database. After owner approval, the archive was verified by restoring all 34 tables and the single settings row into a fresh isolated PostgreSQL cluster. The maintenance database was then verified to have its original public schema with zero remaining relations. The store database was separate. Home and Weekly Planner both returned HTTP 200 after cleanup. The backup and object inventory are kept locally outside Git.

All device measurements use real browser engines on a Linux computer. Physical Android hardware, field Web Vitals and native-speaker acceptance require separate observation. The branch has no recorded automatic GitHub deployment. The production branch and deployment settings were left untouched.
