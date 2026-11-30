# Retail storefront verification

The browser completed **68 route and state variants** on the new retail interface. Each was captured at 390 × 844, 768 × 1024 and 1440 × 900 in English and Amharic, with light and dark appearances. The result includes **816 viewport and 816 full-page screenshots**. All requests used a guarded loopback audit database and synthetic accounts. The browser opened genuine customer, guest, owner MFA and courier sessions. [Route results](route-checks.json) · [Verified assets](assets.json)

| Screen | Phone | Desktop | All 12 combinations |
|---|---|---|---|
| Home | [English, light](gallery/home-en-light-390.webp) | [Amharic, dark](gallery/home-am-dark-1440.webp) | [Home contact sheet](gallery/home-matrix.webp) |
| Weekly Planner | [Amharic, dark](gallery/digital-detail-am-dark-390.webp) | [English, light](gallery/digital-detail-en-light-1440.webp) | [Product contact sheet](gallery/digital-detail-matrix.webp) |
| Populated cart | [English, light](gallery/cart-en-light-390.webp) | [Amharic, dark](gallery/cart-am-dark-1440.webp) | [Cart contact sheet](gallery/cart-matrix.webp) |
| Owner order | [Amharic, dark](gallery/owner-order-am-dark-390.webp) | [English, light](gallery/owner-order-en-light-1440.webp) | [Owner order contact sheet](gallery/owner-order-matrix.webp) |

The contact sheets show English light, English dark, Amharic light and Amharic dark from top to bottom. Each row runs from phone to tablet to desktop. Order references, private links and timestamps are masked in operational evidence.

## Layout and accessibility

The 272 mobile axe-core scans used the WCAG 2.0, 2.1 and 2.2 A and AA tags. They reported 0 automatic violations. The capture matrix recorded 0 page-level horizontal overflows, 0 undersized standalone targets, 0 rendered document-language mismatches and 0 capture errors. The custom 44 px probe excludes genuine inline prose links. These observations cover the tested states and date. [Machine-readable results](route-checks.json)

Keyboard-only tests selected a search department, typed a query and navigated to the results with Enter in all six language/viewport combinations. The skip link moved focus into the main content. Wherever the menu trigger was visible, Enter opened the dialog, Tab stayed inside and Escape restored focus to the trigger. The signed-out account action exposed its visible name in both locales, including the icon-only phone form. [Keyboard results](keyboard.json) · [Account labels](labels.json)

Real Chromium tab zoom at 100%, 200% and 400% checked Home, Weekly Planner, Shop, Cart and Login in both languages. All 30 combinations preserved document width, page language and access to focused category links. On the populated Cart, the quantity control wraps below the unit price on phones and has 12 px of clearance when inline on desktop. [Browser zoom evidence](zoom.json)

## Public and error screens

Nine signed-out routes were checked for visible sample/demo/test-payment wording, eager image failures and links without names. These checks passed for the current synthetic catalog. [Public-page results](public-check.json)

A genuinely missing URL returned HTTP 404 and displayed the selected language and theme. The return action measured 46 px high. Both languages were present in the raw HTTP document’s language attribute, title and customer-facing heading for the appropriate session. The cookie also preserved the chosen language with JavaScript disabled. The standalone page now honors a system dark preference with JavaScript disabled. Its measured background matches the JavaScript-enabled result in both appearances. The protected 403 was exercised with an actual denied account. The 419, 429, 500 and 503 visuals rendered the existing Laravel error views from the isolated fixture process under each preference. [404 response and rendered state](unmatched.json)

The runs used desktop Chromium with emulated screen sizes and real browser zoom. They do not establish native mobile screen-reader behavior, native-speaker acceptance, live payment processing or field performance.

## Final no-script dark theme correction

The full 816-view matrix ran before the final CSS fallback for system dark mode without JavaScript. After that correction, the four representative routes were loaded again in both locales, both themes and all three sizes. All 48 viewport and 48 full-page captures completed. 46 of the viewport images and 47 of the full-page images matched the original matrix pixel-for-pixel. The refreshed routes produced 0 automatic accessibility violations and 0 overflow findings. The three differing pairs were confined to the hero image region, with at most 91 levels of change on a 255-step color channel. Cart, product and owner images matched pixel-for-pixel. The gallery above uses the refreshed images. [Image comparison measurements](equivalence.json) · [Build fingerprints](assets.json) · [Real error responses with and without scripts](unmatched.json)
