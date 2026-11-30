# BirrCart interface system

The display face is Bricolage Grotesque. Its broad forms echo the stationery and workspace photography without competing with the prices. DM Sans carries longer descriptions and form labels. Noto Sans Ethiopic supplies the Ethiopic glyphs. All three are self-hosted. The header pairs the BirrCart wordmark with an original ብር shop mark. Wide screens expose a search field; the same search route is one tap away on phones.

The palette, theme aliases, type scale, container widths, responsive scale, spacing, corner radii, elevation, focus, icon sizes and motion live in `resources/css/tokens.css`. The main colors are paper, white, ink, forest and gold. Dark mode switches paper to green-tinted ink and uses a pale green action color. Gold is a small accent on forest. Meaningful statuses add text and a Lucide symbol as well as color. Money is stored in integer santim and formatted for the selected language. Timestamps display the Gregorian date and time in Africa/Addis_Ababa.

Shared React primitives live in `resources/js/components/store/system.tsx` and `components/ui`. The shell provides search, navigation, language, theme, account, cart and conditional support contacts. The same formatted amount, status, heading, empty result, stepper and activity choices are used through discovery, purchase and fulfillment. Forms use native controls or the existing Radix primitives. Receipt and staff workspaces favor an easy-to-read amount, clear status and long labels that wrap.

No UI package, animation library or runtime font service was added.

## Components in use

| Need | Implementation |
|---|---|
| Primary, secondary and destructive actions | The store action classes and shared Radix-compatible Button use semantic foreground, surface, border and focus tokens. Destructive confirmations retain their existing wording. |
| Fields and errors | FormField associates the native control and its label. Shared Input, Select, Checkbox, PasswordInput and InputError handle identity and account forms. Existing Inertia forms retain values on validation failures. |
| Commerce cards and details | ProductCard owns the image, kind, name, amount and optional offer. Price and the store context use the same ETB formatter. QuantityStepper observes the caller’s limits and exposes both controls by name. |
| Navigation and headings | The shell, page and section headings, breadcrumbs, SectionTabs and catalog pagination retain ordinary links and real destinations. The mobile drawer uses Radix dialog focus management. |
| Feedback | The status label, icon and tone are shared between receipts and operations. Timeline, inline alerts, Toast, Skeleton and empty-state components cover progress, validation and loading. |
| Operational density | The same shell holds the merchant sections and delivery workspaces. FormField and tables with row and column headers group operational data. |
| Motion | Home uses the photo mask and seal, shop shelves settle, multiple packs can stack, and the category strip supports explicit controls and focus. Reduced-motion preferences use static content. The count responds once to an increase. |

The token check in the browser suite scans handwritten presentation CSS and React source. It flags hard-coded hex colors, individual text sizes and arbitrary Tailwind design values. The existing CI browser command runs it with the other acceptance tests. [Home, digital detail and order examples](screens/phases/phase2/after/gallery/)
