# Accessibility and performance

## Browser and assistive technology

The full audit checked 68 route and state variants across both locales, both themes and three viewports, totaling 816 viewport and 816 full-page captures. The mobile pages produced 272 axe-core scans using the WCAG 2.0, 2.1 and 2.2 A/AA tags. The reports contained 0 automatic violations. Page-level horizontal overflow occurred in 0 combinations. The separate 44 px target-size probe recorded 0 undersized standalone controls on React pages and a 20 px-high link on the six standalone Blade errors. The latter needs a change in the server error layout. Inline links inside paragraphs are excluded from this custom target probe. [Machine results](screens/after/matrix.json) · [Open scope requests](backend-requests.md)

The regression suite exercises desktop and mobile keyboard navigation, drawer Escape and focus return, customer account recovery, and receipt, owner and courier interactions. The 390 px Amharic journey completed a synthetic 625 birr pack purchase with an 85 birr Bole delivery fee, validated the purchased file link, assigned delivery through an owner MFA session, and returned to the updated customer receipt after delivery. [Browser tests](../../tests/Browser/) · [Amharic buyer, owner and courier](screens/amharic-journey/)

Orca 51.1 in headed Chromium 155 passed the visible Home and Weekly Planner titles and their actions to Speech Dispatcher in both languages. The session exercised skip-link activation, heading navigation and action focus. The spoken strings included “Shop the pack”, “ጥቅሉን ይመልከቱ”, “Add to cart” and “ወደ ጋሪ ጨምር”. Listening to pronunciation with a native Amharic speaker and running a session with Android TalkBack or iOS VoiceOver are still open. [Orca spoken-output extracts](screens/after/orca-spoken.md)

Real desktop Chrome tab zoom used 100%, 200% and 400% on Home, Weekly Planner, Shop, Cart and Login in both languages. All 30 combinations fit their resulting viewport and had no clipped actionable items. On the horizontal category strip the check focused each link and verified its bounds inside the scroll container. The storefront suite separately checked 320 px-wide mobile reflow and portrait and landscape tablet sizes. The motion probe verified the CSS photo reveal and seal at two scroll positions, the static reduced-motion alternative, and keyboard operation of the category controls. [Zoom results](screens/after/zoom.json) · [Motion evidence](screens/motion/)

## Throttled mobile measurements

Three independent loads per page and condition used a 390 × 844 Chromium viewport, fourfold CPU slowdown, 1.6 Mbit/s down, 0.8 Mbit/s up and 120 ms added network latency. A local proxy gzipped HTML, CSS and JS at level 6. Cold runs disabled the HTTP cache. Warm runs primed static assets in the browser cache and reloaded the page. Navigation required a server-rendered H1. Columns show the original result followed by the redesign result.

| Cache | Page | Median LCP | Maximum CLS | Median slowest menu interaction | Median transfer | Median JS transfer |
|---|---|---:|---:|---:|---:|---:|
| Cold | Home | 1.324 s → 1.536 s | 0.0093 → 0.0737 | 120 ms → 104 ms | 404,450 B → 439,189 B | 166,266 B → 168,972 B |
| Cold | Weekly Planner | 1.176 s → 1.272 s | 0.000662 → 0.000016 | 120 ms → 104 ms | 337,265 B → 356,076 B | 165,371 B → 168,360 B |
| Warm | Home | 0.272 s → 0.268 s | 0.0000 → 0.0000 | 160 ms → 128 ms | 6,535 B → 6,557 B | 0 B → 0 B |
| Warm | Weekly Planner | 0.248 s → 0.244 s | 0.0000 → 0.0000 | 120 ms → 104 ms | 3,893 B → 4,050 B | 0 B → 0 B |

Home transferred +34,739 total bytes and +2,706 JavaScript bytes on a cold visit. Weekly Planner transferred +18,811 total bytes and +2,989 JavaScript bytes on a cold visit. The current storefront includes the locally hosted Bricolage display face, a responsive editorial hero and revised page components. The build added no runtime animation package. The receipt and operational workspaces stay in their own route chunks. [Image and font sources](asset-licenses.md)

The menu interaction column uses Chromium Event Timing for opening and dismissing the mobile menu. A lab interaction sample cannot establish field INP. These tests used browser emulation on Linux and did not include physical midrange Android hardware. The benchmarks measure local SSR and browser work under controlled throttling. Production CDN latency and field p75 Web Vitals require observation after deployment. [Original cold](screens/before/mobile-metrics.json) · [Final cold](screens/after/mobile-metrics.json) · [Original warm](screens/before/mobile-warm-metrics.json) · [Final warm](screens/after/mobile-warm-metrics.json) · [Reproduction](visual-verification.md)
