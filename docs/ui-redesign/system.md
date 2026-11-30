# BirrCart interface system

The display face is Bricolage Grotesque. Its broad forms echo the stationery and workspace photography without competing with the prices. DM Sans carries longer descriptions and form labels. Noto Sans Ethiopic supplies the Ethiopic glyphs. All three are self-hosted. The header pairs the BirrCart wordmark with an original ብር shop mark. Wide screens expose a search field; the same search route is one tap away on phones.

The palette, theme aliases, type scale, container widths, responsive scale, spacing, corner radii, elevation, focus, icon sizes and motion live in `resources/css/tokens.css`. The main colors are paper, white, ink, forest and gold. Dark mode switches paper to green-tinted ink and uses a pale green action color. Gold is a small accent on forest. Meaningful statuses add text and a Lucide symbol as well as color. Money is stored in integer santim and formatted for the selected language. Timestamps display the Gregorian date and time in Africa/Addis_Ababa.

Shared React primitives live in `resources/js/components/store/system.tsx` and `components/ui`. The shell provides search, navigation, language, theme, account, cart and conditional support contacts. The same formatted amount, status, heading, empty result, stepper and activity choices are used through discovery, purchase and fulfillment. Forms use native controls or the existing Radix primitives. Receipt and staff workspaces favor an easy-to-read amount, clear status and long labels that wrap.

No UI package, animation library or runtime font service was added.
