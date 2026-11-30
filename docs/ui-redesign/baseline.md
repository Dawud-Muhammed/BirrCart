# Design baseline

The development branch presented a split home hero, rounded category tiles and repeated green-tinted panels. Its compact product card and frequent overlines had similar weight across several sections. Shopping pages, owner tools and the starter account forms used different visual systems. Merchant pages had several English-only labels in the Amharic experience. Standalone error responses embedded a separate palette, font and spacing directly in Blade.

The twelve existing Linux visual regression captures were reproduced by a clean five-case Chromium run and preserved as WebP files in [the baseline gallery](screens/before). Home, the Weekly Planner detail and an authenticated owner order appear at 390 and 1440 px in light and dark. The magenta patches on the order screens deliberately mask generated references and event timestamps. Only synthetic data is used.

## Mobile measurements

Three new cold Chromium loads for each page used a 390 × 844 viewport, a fourfold CPU slowdown, 120 ms added latency, 1.6 Mbit/s downstream and 0.8 Mbit/s upstream. A loopback proxy gzipped text, JS, CSS and HTML at level 6. Browser cache was disabled. The LCP and CLS observers started before navigation. The interaction sample opens and dismisses the mobile menu. Test results describe this laboratory setup. Real traffic is required to establish field percentiles.

| Page | Median LCP | Maximum CLS | Median transfer | Median JS transfer | Median slowest measured menu interaction |
|---|---:|---:|---:|---:|---:|
| Home | 1.324 s | 0.0093 | 404,450 B | 166,266 B | 120 ms |
| Weekly Planner | 1.176 s | 0.0007 | 337,265 B | 165,371 B | 120 ms |

The raw samples are in [mobile-metrics.json](screens/before/mobile-metrics.json). Repeat with `node tests/Browser/visual/measure.mjs <output-directory>` against the loopback store. Use the same build configuration and do not share the machine with active compilation during a performance comparison.

The [full contact sheets](screens/before/gallery) cover 68 route and state variants with 816 viewport captures. The [matrix](screens/before/matrix.json) records zero horizontal overflow at 390, 768 and 1440 CSS pixels. Six Amharic captures of a genuine unmatched route returned an English 404. The merchant overview, operational metrics and management-section headings stayed in English in the original Amharic session.
