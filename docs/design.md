# BirrCart storefront design and assets

BirrCart uses the merchant's blue-and-cyan cart mark. The masthead, account and staff pages, standalone error screens and account emails use a horizontal arrangement of the supplied artwork. The footer keeps its original stacked arrangement. The browser and home-screen icons use the cart symbol.

## Color and type

| Role | Light | Dark |
| --- | --- | --- |
| Page and card | White `#ffffff` | Black `#000000` |
| Main text | Navy `#102d63` | Ice white `#edf6ff` |
| Secondary text | Slate blue `#40577a` | Pale blue `#b0c6df` |
| Main action | Royal blue `#0047be` | Sky blue `#86cfff` |
| Text on main action | White `#ffffff` | Deep blue `#00192c` |

Cyan comes from the logo. Borders, keyboard focus and hover treatments use the same palette. Errors, confirmed payments and pending orders have distinct status colors and written labels. Google Sans serves Latin text throughout the interface. Noto Sans Ethiopic supplies regular and bold Amharic glyphs. The fonts and their licenses ship with the store. [Theme tokens](../resources/css/tokens.css) · [Google Sans](https://github.com/google/fonts/tree/main/ofl/googlesans) · [Noto Sans Ethiopic](https://github.com/google/fonts/tree/main/ofl/notosansethiopic)

## Home and catalog

The hero shows the scheduled featured product, its current price and one link to its detail page. A featured bundle lists its active components. When the bundle has no photo, the hero can show the preview of an included item. An item without artwork uses a category icon on its catalog card. Pointer hovers, keyboard focus and short scroll-entry effects are shared across pages. The interface honors reduced motion.

| Asset | Source and use |
| --- | --- |
| `public/brand` and `public/favicon.ico` | Scaled arrangements and crops of the BirrCart logo supplied by the owner. |
| `public/images/catalog` | Twelve WebP images in two sizes. Each pair shows an excerpt from the first page of one of the six actual printable PDFs. The full files remain in private storage. |
| `public/images/store/studio-still-life-*` | Licensed photograph by Alda Vasco for Prophsee Journals, retained in the editorial library. [Photograph](https://unsplash.com/photos/a-green-notebook-sitting-on-top-of-a-wooden-table-KAnmK-kavKM) · [License](https://unsplash.com/license) |
| Merchant catalog images | The owner's configured product image takes precedence over a document preview or category icon. |

The Laravel seeder uses `ProductFactory` to create one notebook, six printables, eight services and one mixed pack. A fresh local or testing installation can run `php artisan migrate --seed`. Existing installations can run `php artisan db:seed --class=CatalogImageSeeder` to refresh the previous catalog image paths while preserving merchant photos, inventory and prices. Replacing a printable in the owner workspace clears its old automatic preview. [Catalog seed tests](../tests/Feature/CatalogSeedTest.php)

## Shopping and verification

The language control follows the current page and retains the chosen language on later visits. Product names, navigation, checkout and staff screens support English and Amharic. Printable previews show the actual language of the purchased document.

The release check covered 14 screens in both languages and themes at 390, 768 and 1440 pixels. All 168 views fit the viewport. All 56 mobile accessibility scans passed. The 403 and 404 checks used the application routes. The 419, 429, 500 and 503 checks rendered their actual error templates in isolation. Chromium and Firefox both opened the featured pack with the keyboard.

The browser suite exercises the featured product, mixed purchases, account recovery, delivery, reduced motion, mobile transfer budgets and reference screenshots. [Browser checks](../tests/Browser/) · [Phone storefront](../tests/Browser/store.spec.ts-snapshots/home-390-light-linux.png) · [Desktop storefront in Amharic](../tests/Browser/store.spec.ts-snapshots/home-1440-dark-am-linux.png) · [Chapa setup and testing](payments.md#test-chapa-on-a-separate-installation)
