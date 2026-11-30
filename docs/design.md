# BirrCart storefront design and asset provenance

The featured pack pairs one physical Studio Notes notebook with the three-page Weekly Planner. The product detail lists each component and computes the savings from current individual prices. The licensed fonts, product pictures and PDFs are served locally. Production inventory, prices and photography require owner approval.

## Screens

| Screen         | Main action                                                  | Phone layout                                                 | Wide layout                                                                            |
| -------------- | ------------------------------------------------------------ | ------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| Home           | Open the owner’s scheduled featured pack                     | Full-width pack photograph above its price and purchase link | Paper panel alongside the photograph, followed by catalog shortcuts and featured items |
| Digital detail | Inspect the format and included file names, then add to cart | Product artwork followed by the price and file details       | Product artwork and purchase information in adjacent columns                           |
| Owner order    | Inspect payment, review evidence and assign delivery         | Stacked forms and history                                    | Summary, review and assignment controls in the owner workspace                         |

## Tokens

The storefront declarations live in `resources/css/store.css`. Color and appearance follow the shared `appearance` cookie and local preference. All theme choices use the same semantic tokens.

| Role             | Light     | Dark      |
| ---------------- | --------- | --------- |
| Page             | `#f9f8f3` | `#161c18` |
| Panel            | `#fffefa` | `#1e2820` |
| Text             | `#202a23` | `#f1f1e8` |
| Secondary text   | `#526255` | `#b6c5b6` |
| Primary action   | `#194c36` | `#afdab6` |
| Text on primary  | `#fffdf4` | `#142c1e` |
| Gold accent text | `#835b10` | `#e8c47b` |

DM Sans is the interface face. DM Serif Text is used for the wordmark and display titles. Noto Sans Ethiopic supplies Ethiopic characters. The interface sizes text in rem units. The drawer traps keyboard focus and restores it to the trigger through Radix Dialog. Physical fees, sale prices and totals come from Laravel. Delivery and payment timelines are displayed in Africa/Addis_Ababa.

## Assets

| Files                                                                            | Origin and terms                                                                                                                                                                                                                                                                   |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `public/fonts/store/dm-sans.woff2`, `dm-serif.woff2`, `noto-sans-ethiopic.woff2` | Fontsource subset distributions of DM Sans, DM Serif Text and Noto Sans Ethiopic. SIL Open Font License 1.1 notices accompany the files.                                                                                                                                           |
| `public/images/store/studio-desk-pack.webp` and the small responsive rendition   | Original synthetic product photograph, generated using the built-in OpenAI image-generation tool. Brief: overhead editorial still life on mustard, a forest-green clothbound Studio Notes notebook, a printed weekly planner, brass clip and cream pencil in late-afternoon light. |
| `public/images/store/studio-notebook.webp`                                       | Original synthetic product photograph, generated with the same tool. Brief: a single forest-green clothbound A5 notebook on terracotta under directional studio light with a gold stamped cover.                                                                                   |
| `public/images/store/brand-studio.webp`                                          | Original synthetic service portfolio illustration generated with the same tool. Brief: geometric brand specimen sheets and rust, cream and ochre stationery on a warm peach surface.                                                                                               |
| Six remaining WebP covers and six PDFs under `database/demo`                     | Original sample artwork and worksheets made for this repository. The PDFs use Liberation Sans, distributed under SIL OFL. The seeded copies are in private storage. All six downloads contain functional print-ready worksheets in English.                                        |
| Icons                                                                            | Lucide, ISC license distributed with `lucide-react`. The four-petal BirrCart mark is original project artwork.                                                                                                                                                                     |

Font distributions and project source terms can be checked in the [DM Sans repository directory](https://github.com/google/fonts/tree/main/ofl/dmsans), [DM Serif Text directory](https://github.com/google/fonts/tree/main/ofl/dmseriftext), [Noto Sans Ethiopic directory](https://github.com/google/fonts/tree/main/ofl/notosansethiopic) and [Liberation Fonts repository](https://github.com/liberationfonts/liberation-fonts).

## Checks

`tests/Feature/StorefrontTest.php` exercises scheduled content, price eligibility, Amharic search, category and type filtering, hidden products, canonical URLs, bundle details, private file metadata, language persistence, sitemap controls and per-page query ceilings. The homepage ceiling is ten statements, the catalog ceiling eight and digital detail six in the isolated PostgreSQL test environment. A clean local or staging seed creates synthetic data only. The seed rejects production.

The seeder provides one notebook, six digital worksheets, eight bookable service packages and one physical-plus-digital pack. A smoke journey adds the pack, chooses Bole delivery and confirms a 625 ETB demo order (540 ETB for the pack and 85 ETB delivery). One verified payment unlocks the planner immediately while delivery remains pending. Real delivery coverage, merchant verification and business policies require separate production approval.
