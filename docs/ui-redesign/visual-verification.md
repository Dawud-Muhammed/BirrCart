# Reproduce the UI checks

Use a development checkout, the locked dependencies, Chromium from Playwright, ImageMagick, Fontconfig and a disposable local PostgreSQL database named `birrcart_ui_audit`. The harness rejects any other database, external database hosts and non-loopback HTTP origins. The data and accounts in this database are synthetic. The normal browser suite uses a separate `birrcart_browser` database.

```sh
export APP_ENV=testing DB_DATABASE=birrcart_ui_audit DB_URL=
export APP_URL=http://127.0.0.1:8056
export COMMERCE_SANDBOX_ENABLED=true CHAPA_ENABLED=false
export MANUAL_PAYMENT_ENABLED=true MANUAL_PAYMENT_INSTRUCTIONS='Synthetic transfer instructions for the UI audit.'
export SESSION_DRIVER=database QUEUE_CONNECTION=database CACHE_STORE=database
export STORE_INDEXABLE=false APP_DEBUG=false MAIL_MAILER=array
php artisan migrate --seed
npm run build:ssr
```

Start `php artisan inertia:start-ssr` in the project directory if the local renderer is stopped. Start `php artisan serve --no-reload --host=127.0.0.1 --port=8056` with the same database environment. Use an isolated HTTP port for audit fixtures. Run from a third terminal in this same environment.

```sh
BIRRCART_AUDIT_AXE=1 BIRRCART_AUDIT_FULL=1 node tests/Browser/visual/capture.mjs docs/ui-redesign/screens/after .local/redesign/frames-after
node tests/Browser/visual/measure.mjs docs/ui-redesign/screens/after
```

The performance tool defaults to the local storefront at port 8042. Set `BIRRCART_METRICS_ORIGIN` to override it with another loopback storefront. The privacy-preserving proxy accepts only the two measured public pages and their static resources. It uses gzip level 6 and discards cookies.

The matrix opens real HTML routes and signs into synthetic customer, owner and courier accounts through the normal login and owner MFA forms. Separate sessions cover an unverified email, a pending login challenge, a guest order and a mixed cart. Each capture uses a 390 × 844, 768 × 1024 or 1440 × 900 CSS-pixel viewport. It waits for fonts, reads the actual document language, checks reflow and saves the viewport. For every page the 12-image contact sheet shows English light, English dark, Amharic light and Amharic dark from top to bottom, with phone, tablet and desktop from left to right. Full-page mode scrolls through the document to load below-fold imagery, then also saves full-height JPEGs and a second gallery under `full-gallery/`. The full-resolution viewport PNGs and full-page JPEGs stay in the supplied scratch directory. The WebP gallery and JSON evidence can be committed. An extra command-line argument selects a screen ID for a focused recapture.

The 403 and 404 checks request real application routes. The 419, 429, 500 and 503 samples render the existing Laravel error views directly in the isolated fixture process. This exercises the presentation without deliberately causing an outage or exhausting a rate limit. The storefront disables public spin by default. Only the dedicated visual fixture database has a synthetic approval to expose its visitor and customer screens.

The normal Playwright suite remains the behavioral and visual-regression gate. Run `bash tests/Browser/run.sh` against its separate documented mailbox. It verifies owner MFA login, assignment, a referred guest purchase, private file access, delivery, customer account recovery, keyboard navigation, accessibility and cold-transfer budgets. Regenerate baselines only after reviewing the changes, and follow regeneration with a fresh comparison.

For a warm-cache sample, run the performance command with `BIRRCART_METRICS_CACHE=warm`. Each isolated browser profile first loads the same page to completion and then navigates away before its measured load. The measurement proxy gives static builds, fonts and images a one-hour freshness lifetime in this mode. These controlled timings isolate repeat-visit asset reuse. They do not measure a live CDN.

To exercise actual desktop browser zoom, run `node tests/Browser/visual/zoom.mjs path/to/zoom.json`. The test temporarily loads a loopback-only Chrome extension, applies the browser’s tab zoom API at 100%, 200% and 400%, and measures viewport overflow and clipped accessible controls for Home, a digital product, Shop, Cart and Login in each language.

On a running Linux desktop with Orca, open Home, press Tab to reach “Skip to content”, activate it, use heading navigation, and tab to “Shop the pack”. Repeat on Weekly Planner and listen for “Add to cart”. Switch to Amharic, repeat and examine whether the heading and action names follow the document language. The automated accessibility tree and a real assistive-technology spoken-output check provide different evidence. A native Amharic speaker must assess pronunciation.

For motion, run `node tests/Browser/visual/motion.mjs path/to/evidence`. It measures the photo mask and seal transforms at two scroll positions, tests the reduced-motion fallback, and activates the mobile category controls from the keyboard. The attached frames document the actual resting and scrolled chrome states.


The Amharic transaction test uses a separate local PostgreSQL database named `birrcart_ui_audit_journey`. Configure a loopback server with this database, migrate and seed it, and set the same test-only payment options as above. Run `node tests/Browser/visual/amharic.mjs path/to/evidence` with that server’s `APP_URL` and dedicated database name. It adds the real seeded pack, checks an out-of-area address, quotes 85 birr for Bole, confirms a 625 birr simulated sale, inspects the released PDF link, signs into the owner workspace through MFA, assigns a courier, records delivery and checks the buyer’s updated receipt.
