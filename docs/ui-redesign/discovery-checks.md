# Discovery checks

On 30 November 2026 the redesigned local store was exercised in Chromium 159.0.8154.6, against the actual Laravel storefront and synthetic catalog. These interactions used isolated browser sessions.

| Check | Observed result |
| --- | --- |
| Search, filter and sort | The expanded filter form sent a browser **GET** to `/shop` with `q=Studio Notes`, `kind=physical`, `category=Stationery` and `sort=price-desc`. All four controls retained their values after navigation and the sole matching card was Studio Notes. Clearing filters restored the catalog. An unmatched query displayed the empty state and its recovery link. |
| Scoped discovery | Digital Products and Services each displayed the affiliate link and omitted the product-type selector. The 390 px home included five product cards across the active sections. The tested physical, digital, service and bundle details all exposed a price and an enabled purchase action. Weekly Planner displayed its filename and the verified-payment access notice. The featured bundle exposed its component list. |
| Category navigation | At 390 px, the category row measured 366 CSS px inside the viewport and 749 px across its contents. The Next button moved the row from 4 to 216 px and Previous returned it to 4 px. Starting on the first category, three Tab presses made Bundles visible and focused. Enter navigated to `/shop?kind=bundle` and showed Studio Desk Pack. |
| Server rendering | Raw initial HTML included a heading, document title, sharing title and absolute canonical URL on Home, Shop, Digital Products, Services, Weekly Planner, the mixed bundle and the query `/search?q=planner`. |
| Reflow | Nine routes at 320 CSS px, in English and Amharic and in light and dark, produced 36 checked layouts. Each heading remained visible and no document exceeded the viewport width. The intentional horizontal category rail was independently operable with buttons and keyboard. |
| Product sheet | The digital preview uses the cover’s intrinsic 4∶3 ratio. Same-named entries retain their server-provided count and display as one filename with the count alongside. The public UI uses cover artwork and the filenames the application already supplies. |
| Search icon spacing | Initial visual inspection found the placeholder and magnifier overlapping. The corrected selector leaves 40 CSS px of input padding. At 390 px the glyph ends at x=44 and the text begins at x=56. |

The production-built hero was checked in Chromium 159.0.8154.6 and Firefox 159.0 with 390 × 844 CSS px viewports. Its initial circular window measured 35% in both engines. After 200 CSS px of scroll the window reached 106.66% and the seal turned approximately 63 degrees. Switching the system preference to reduced motion produced an unclipped photo and removed the seal transform in both engines.

On the Shop page, the final card began at 0.92 scale with a 4 CSS px vertical offset while it was offscreen. At partial entry it measured 0.969 in Chromium and 0.969 in Firefox. Fully visible cards reached scale 1 with zero offset. Reduced motion removed the animation and transform in both engines. These readings use the final production stylesheet, including the clip on the photo container that lets its view timeline follow the page scroll.

The compiled storefront’s keyboard focus indicators, placeholders, input borders and account deletion button were checked in light and dark. The local test customer opened Profile settings and inspected the button in both themes. At 390 CSS px, both engines measured the Forgot your password link at approximately 158 × 44 CSS px and Sign up at 51 × 44 CSS px. [Contrast results](contrast.md)

These checks used browser viewports on the owner's PC. Actual Android device behavior and field responsiveness still require measurements on representative customer hardware.
