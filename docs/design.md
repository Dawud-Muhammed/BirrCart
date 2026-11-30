# BirrCart storefront design and asset provenance

The featured pack pairs one physical Studio Notes notebook with the three-page Weekly Planner. The product detail lists each component and computes the savings from current individual prices. The licensed fonts, product pictures and PDFs are served locally. Production inventory, prices and photography require owner approval.

## Screens

| Screen         | Main action                                                  | Phone layout                                                 | Wide layout                                                                            |
| -------------- | ------------------------------------------------------------ | ------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| Home           | Open the owner’s scheduled featured pack                     | Portrait pack scene, price, purchase action, film and 3D controls | Full-bleed studio scene followed by a bento category grid and current offers |
| Digital detail | Inspect the format and included file names, then add to cart | Product artwork followed by the price and file details       | Product artwork and purchase information in adjacent columns                           |
| Owner order    | Inspect payment, review evidence and assign delivery         | Stacked forms and history                                    | Summary, review and assignment controls in the owner workspace                         |

## Tokens

Deep forest green, warm paper and gold tie the product photography to the navigation, frosted panels and buttons. Discount labels use red. The shared colors and type scale for both appearances live in `resources/css/tokens.css`.

| Role | Light | Dark |
|---|---|---|
| Page | `#fbfaf4` | `#101712` |
| Panel | `#ffffff` | `#1a241d` |
| Text | `#161b18` | `#f2f5ee` |
| Secondary text | `#515b52` | `#bec9bd` |
| Primary action | `#16533e` | `#94dc9e` |
| Text on primary | `#ffffff` | `#0d301b` |
| Sale badge | `#b12422` | `#ffaaa0` |

Lobster supplies the Latin wordmark, titles, navigation, product names and body copy. The font ships in its original regular cut and the interface uses heavier styling. Amharic uses the dedicated bold Noto Sans Ethiopic face. DM Sans gives prices and editable fields clearly distinguishable numbers and letters. All faces load from the store’s own origin. [Lobster and its license](https://github.com/google/fonts/tree/main/ofl/lobster) · [Noto Sans Ethiopic and its license](https://github.com/google/fonts/tree/main/ofl/notosansethiopic)

[Phone hero](../tests/Browser/store.spec.ts-snapshots/home-390-light-linux.png) · [Amharic desktop hero](../tests/Browser/store.spec.ts-snapshots/home-1440-dark-am-linux.png) · [Category grid](ui-redesign/studio/categories.webp) · [Rotated 3D model](ui-redesign/studio/pack-3d.webp)

## Interaction

The featured Studio Desk Pack opens with a responsive still. Playing the film loads an eight-second silent camera move, with independent portrait and landscape editions. Opening the 3D view loads Three.js and React Three Fiber. The model uses portions of the catalog artwork for the notebook cover, planner and plinth. Shoppers can drag the model, turn it with arrow keys or buttons, or restore the front view. Devices without WebGL, and devices that lose their graphics context, show the pack photograph. If the merchant changes the featured product or its artwork, the hero uses that product's own image.

Motion supplies the short transition between page paths. GSAP and ScrollTrigger load on the first homepage scroll for the hero and category grid. Reduced motion keeps the page and cards still. The film and 3D model start only when the shopper asks for them. The catalog uses a wide lead tile when browsing a full, featured collection. Search and sorted results keep a uniform layout for comparison.

## Assets

| Files | Origin and use |
| --- | --- |
| `public/fonts/store/*.woff2` | Self-hosted font subsets. The respective font licenses are included in the same directory. |
| `public/images/store/cinema/*` | Two original stills made with the Studio Desk Pack image as the product reference. The eight AVIF/WebP posters are accompanied by two silent H.264 films. FFmpeg animates a camera push and return over each generated still. |
| `public/images/store/studio-pack-hero-*`, `studio-pack-mobile-*` and `studio-desk-pack*.webp` | Original BirrCart product mockup of Studio Notes and a printable weekly plan, generated specifically for this catalog. The desktop crop leaves space for a live heading. The phone crop shows both items. |
| `studio-notebook`, `weekly-planner`, `application-log`, `study-plan`, `content-calendar`, `stock-worksheet`, `client-brief` | Original BirrCart product and document-cover mockups. Each has a 960 × 720 WebP plus a 360 × 270 thumbnail. The six paid files continue to use private storage. |
| `brand-starter-session`, `poster-design`, `social-media-plan`, `short-video-edit`, `content-writing`, `website-design-review`, `product-catalogue-layout`, `campaign-planning` | Eight original commissioned-style concept images generated for the BirrCart catalog, each showing an example of that service's deliverable. |
| Earlier editorial and shared-service artwork | Source attribution and historic use are recorded in the [redesign asset register](ui-redesign/asset-licenses.md). |

The current stationery and service images were generated with OpenAI ImageGen and encoded locally. They are product mockups and visual examples. Physical stock photography and actual client portfolio work can be supplied through the merchant catalog. Customer-uploaded or merchant-selected image URLs take priority. The reference screenshot provided layout and photographic direction.

The default local seed supplies the branded images. To refresh artwork on existing catalog rows, run `php artisan db:seed --class=CatalogImageSeeder` against the intended store. This image-only seeder preserves stock, pricing and configured merchant images. It fills missing images on the 16 known slugs and replaces the previous stock service image with the product's own artwork.

## Checks

The studio release was exercised in Chromium and Firefox. Both eight-second film editions played through. The 3D viewer loaded on demand and supported drag, keyboard turns, front-view reset, and return to its trigger. Forcing graphics loss and disabling WebGL both restored the catalog photograph. Extra cases covered a different featured product, a merchant-supplied photograph and an empty catalog. [Studio browser tests](../tests/Browser/studio.spec.ts)

The studio audit checked ten account, checkout, owner and delivery screens in both languages, both themes and three viewport sizes. A second run covered the owner, operations and affiliate dashboards after correcting the sales total’s surface. Its foreground and background measured 11.95:1. The 52 mobile accessibility scans across those two runs reported zero automated violations. An additional 192 captures checked public information, account recovery, settings and six HTTP error pages in both languages and themes at three widths. All fit the viewport.

The earlier retail audit covers English and Amharic across phone, tablet and desktop. A separate browser run checked eight edge cases, including unavailable payments, a sold-out item and a rejected delivery-area edit that retains the entered fee in birr. Each case passed in both languages and themes at all three widths. [Earlier retail audit and gallery](ui-redesign/retail/)

`tests/Feature/StorefrontTest.php` exercises scheduled content, price eligibility, Amharic search, category and type filtering, hidden products, canonical URLs, bundle details, private file metadata, language persistence, sitemap controls and per-page query ceilings. The homepage ceiling is ten statements, the catalog ceiling eight and digital detail six in the isolated PostgreSQL test environment. A clean local or staging seed creates synthetic data only. The seed rejects production.

### Earlier storefront accessibility measurements

On 30 November 2026, Chromium checks covered the seeded homepage and Weekly Planner at 320×700, 390×844, 768×1024, 1024×768 and 1440×900 CSS pixels. Each page was checked in light and dark mode with reduced motion enabled. Axe reported zero violations for the tested WCAG A/AA rules, including text contrast and visible labels matching accessible names. Each page fit the viewport without horizontal scrolling. In both themes, the first Tab exposed the skip link with a 3 px solid focus ring and Enter moved focus to the main landmark. Playwright also exercises the mobile menu using Enter and Escape and verifies that closing it returns focus to its trigger.

A separate desktop Chromium check used browser zoom at 100%, 200% and 400% for both pages in English and Amharic. The effective viewport shrank from 1450 to 725 and 362 CSS pixels. The page content and primary action stayed inside each viewport. The language control updates the document language so the browser can select the appropriate pronunciation after switching languages.

Orca running against Chromium’s Linux accessibility tree announced “Skip to content” as a link, both product headings at level one, “Shop the pack” as a link and “Add to cart” as a button. The check inspected English Speech Dispatcher output. Native mobile screen readers and Amharic pronunciation still need device testing.

A separate local Firefox 159 run opened the catalog and Weekly Planner, added and removed the planner, checked the 390-pixel product and cart layout and 320-pixel cart reflow, and exercised mobile menu, Escape and focus return. The repeatable visual regression gate runs in Chromium.

### Earlier mobile transfer and rendering measurements

The page-weight tests in `tests/Browser/budgets.spec.ts` use a fresh 390×844 Chromium context with the cache disabled. They count navigation and resource timing entries for the initial viewport, including HTML, scripts, images and fonts. Independent runs measured three cold loads per route with 120 ms added latency, 1.6 Mbit/s downstream and 0.8 Mbit/s upstream. The PHP development server served production assets without transfer compression. The read-only deployment container used Caddy compression and server rendering.

| Route | Transfer ceiling | Request ceiling | PHP transfer | Container transfer | Requests | Container median LCP | Container maximum CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | 960 KiB | 30 | 855 KiB | 408 KiB | 26 | 1.67 s | 0.010 |
| Weekly Planner | 860 KiB | 24 | 775 KiB | 342 KiB | 20 | 1.12 s | 0.001 |

Container LCP ranged from 1.54 to 2.04 s on the homepage and 1.09 to 1.23 s on Weekly Planner. The field targets at the 75th percentile are LCP ≤ 2.5 s, INP ≤ 200 ms and CLS ≤ 0.1. Production traffic is required to assess field percentiles, including INP.

The seeder provides one notebook, six digital worksheets, eight service packages and one physical-plus-digital pack. The automated purchase test uses an isolated database to check that a verified payment unlocks the planner while notebook delivery remains pending. The storefront offers payment once the merchant configures a live method. [Payment setup](payments.md)
