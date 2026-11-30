# Design audit and starting point

The starting commit is `a4df4cc` on `development`. The redesign branch is `ui/redesign`. All three owner-supplied screenshots were present. They show compact, image-led storefronts with a clear offer, easy-to-find search, category shortcuts and orderly product grids. The shared motion reference shows a product at large scale with the purchase controls kept together. BirrCart uses that hierarchy with its own merchandise, type and imagery. The reference files were reviewed locally and excluded from Git. [Product-page reference](https://www.pinterest.com/pin/1116540932641249425/)

| Observed in the current interface | Design decision |
|---|---|
| Most sections have the same rounded panel and padding. Category links receive as much visual weight as the actual pack. | Give the available offer the largest image and headline. Use quieter browse rows and reserve panels for grouped controls or important receipts. |
| The header puts a utility bar above a separate row of navigation and scattered icons. Search takes a page visit to start typing. | Retain each destination. Offer a real query field at wide sizes and preserve the direct search action on phones. |
| Store, merchant, identity and settings use different color variables, typography, shadows and navigation. | Define one palette and type scale and render shared navigation around all Inertia surfaces. |
| The order page places payment, shipping, activity and amounts inside similar cards. | Lead with the actual payment amount and status, followed by assignment and history. |
| CSS uses multiple greens, generic grays and off-scale sizes. Operational labels and timestamps use independent helpers. | Move the roles, accessible status labels, money and time into one system. |
| The error views deliver their own inline CSS, without a shared stylesheet. | Track the exact scope exception in the backend request register. |

At baseline, 64 Pest cases passed with 508 assertions. PHPStan level 7, Pint, TypeScript, frontend lint, client and SSR builds and the existing five Chromium cases passed. The 12 before images preserve the phone and desktop Home, digital detail and owner order in both themes. The before and after for this audit-only milestone are the same build. [Before images and measured samples](screens/before/)

Cold mobile baseline with gzip, 4× CPU slowdown, 120 ms latency and 1.6 Mbps download measured Home at 1.324 s median LCP, 0.0093 maximum CLS and 404,450 transferred bytes. Weekly Planner measured 1.176 s, 0.00066 and 337,265 bytes. Opening the menu took a median 120 ms. These are lab measurements.

The branch keeps the backend and operational configuration fixed. No production deployment or infrastructure change forms part of this work. Test transactions use the existing simulators and dedicated local test database.
