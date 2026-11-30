# Light and dark color contrast

Ratios use the sRGB relative luminance of the values in `resources/css/tokens.css`. The background includes the parent surface when a control is transparent. The figures below show two decimals. Pass or fail uses the full-precision ratio. Token names omit the `--bc-` prefix.

Small and standard text needs 4.5∶1. Large text at least 24 CSS px, or bold text at least 18.67 CSS px, needs 3∶1. Interactive outlines, meaningful icons and state indicators need 3∶1 against adjacent colors. The body-text rows use the higher 4.5∶1 threshold even where display type is large. [W3C text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [W3C non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

## Text, display and action colors

| Usage | Foreground / background | Light | Dark | WCAG AA minimum |
| --- | --- | ---: | ---: | ---: |
| Shop titles, product text and prices | `ink` / `paper` | 12.93∶1 | 14.13∶1 | 4.5∶1 |
| Cards, inputs, dialogs and popovers | `ink` / `surface` | 13.62∶1 | 12.33∶1 | 4.5∶1 |
| Empty states and search text | `ink` / `cream` | 11.81∶1 | 11.36∶1 | 4.5∶1 |
| Department names, neutral statuses, secondary buttons and amounts | `ink` / `tint` | 11.42∶1 | 10.15∶1 | 4.5∶1 |
| Breadcrumbs, captions, dates and catalog labels | `muted` / `paper` | 6.15∶1 | 9.07∶1 | 4.5∶1 |
| Hints and explanatory panel text | `muted` / `surface` | 6.48∶1 | 7.92∶1 | 4.5∶1 |
| Masthead search placeholder and helper text | `muted` / `cream` | 5.61∶1 | 7.30∶1 | 4.5∶1 |
| Order summary row labels | `muted` / `tint` | 5.43∶1 | 6.52∶1 | 4.5∶1 |
| Links and section actions | `green` / `paper` | 10.13∶1 | 10.98∶1 | 4.5∶1 |
| Actions and text on a panel | `green` / `surface` | 10.67∶1 | 9.58∶1 | 4.5∶1 |
| Actions beside empty states | `green` / `cream` | 9.25∶1 | 8.83∶1 | 4.5∶1 |
| Navigation chips, category icons and active text | `green` / `tint` | 8.95∶1 | 7.89∶1 | 4.5∶1 |
| Inline validation and error links | `error` / `paper` | 7.41∶1 | 9.58∶1 | 4.5∶1 |
| Authentication alerts and order errors | `error` / `surface` | 7.80∶1 | 8.36∶1 | 4.5∶1 |
| Inline validation within a cream field group | `error` / `cream` | 6.76∶1 | 7.70∶1 | 4.5∶1 |
| Inline validation in the summary | `error` / `tint` | 6.54∶1 | 6.88∶1 | 4.5∶1 |
| Primary button, cart count and checked checkbox mark | `on-green` / `green` | 10.21∶1 | 9.98∶1 | 4.5∶1 |
| Solid destructive action and badge | `on-error` / `error` | 7.80∶1 | 8.36∶1 | 4.5∶1 |
| Masthead, footer, offer badge, owner navigation and forest workspace panel | `on-forest` / `forest` | 10.21∶1 | 10.21∶1 | 4.5∶1 |
| Reversed action inside a forest panel | `forest` / `on-forest` | 10.21∶1 | 10.21∶1 | 4.5∶1 |
| Footer logo mark on the gold field | `forest` / `gold` | 6.04∶1 | 6.04∶1 | 3∶1 for a meaningful icon |
| Attention status text and icon | `error` / `error-tint` | 6.62∶1 | 7.60∶1 | 4.5∶1 |
| Success status text and icon | `success` / `success-tint` | 7.31∶1 | 7.55∶1 | 4.5∶1 |
| Waiting status text and icon | `wait` / `wait-tint` | 7.40∶1 | 8.23∶1 | 4.5∶1 |

The checkout amount and product title use the same ink/surface pairs as body text. The offer caption uses an opaque paper background. Status labels, button labels, and the cart count use opaque fills. Semantic aliases map card and popover to surface, secondary and accent to tint, and muted to cream. The standalone destructive foreground is error-colored text. Filled destructive controls use the dedicated `on-error` foreground.

## Input boundaries and keyboard focus

| Usage | Foreground / background | Light | Dark | WCAG AA minimum |
| --- | --- | ---: | ---: | ---: |
| Field border | `field-edge` / `paper` | 3.46∶1 | 5.37∶1 | 3∶1 |
| Field border | `field-edge` / `surface` | 3.65∶1 | 4.68∶1 | 3∶1 |
| Field border | `field-edge` / `cream` | 3.16∶1 | 4.32∶1 | 3∶1 |
| Field border | `field-edge` / `tint` | 3.06∶1 | 3.85∶1 | 3∶1 |
| Keyboard focus outline | `focus` / `paper` | 5.94∶1 | 9.03∶1 | 3∶1 |
| Keyboard focus outline | `focus` / `surface` | 6.26∶1 | 7.88∶1 | 3∶1 |
| Keyboard focus outline | `focus` / `cream` | 5.42∶1 | 7.26∶1 | 3∶1 |
| Keyboard focus outline | `focus` / `tint` | 5.25∶1 | 6.48∶1 | 3∶1 |
| Active navigation mark or selection edge | `green` / `paper` | 10.13∶1 | 10.98∶1 | 3∶1 |
| Active navigation mark or selection edge | `green` / `surface` | 10.67∶1 | 9.58∶1 | 3∶1 |
| Active navigation mark or selection edge | `green` / `cream` | 9.25∶1 | 8.83∶1 | 3∶1 |
| Active navigation mark or selection edge | `green` / `tint` | 8.95∶1 | 7.89∶1 | 3∶1 |
| Invalid field edge | `error` / `paper` | 7.41∶1 | 9.58∶1 | 3∶1 |
| Invalid field edge | `error` / `surface` | 7.80∶1 | 8.36∶1 | 3∶1 |
| Invalid field edge | `error` / `cream` | 6.76∶1 | 7.70∶1 | 3∶1 |
| Invalid field edge | `error` / `tint` | 6.54∶1 | 6.88∶1 | 3∶1 |
| Workspace field outline or magnifier | `muted` / `paper` | 6.15∶1 | 9.07∶1 | 3∶1 |
| Workspace field outline or magnifier | `muted` / `surface` | 6.48∶1 | 7.92∶1 | 3∶1 |
| Workspace field outline or magnifier | `muted` / `cream` | 5.61∶1 | 7.30∶1 | 3∶1 |
| Workspace field outline or magnifier | `muted` / `tint` | 5.43∶1 | 6.52∶1 | 3∶1 |
| Forest masthead, footer and highlighted panel focus outline | `gold` / `forest` | 6.04∶1 | 6.04∶1 | 3∶1 |
| Selected method border against filled method | `green` / `tint` | 8.95∶1 | 7.89∶1 | 3∶1 |
| Selected checkbox, control fill against owner panel | `green` / `surface` | 10.67∶1 | 9.58∶1 | 3∶1 |
| Select control down-chevron in store.css | `#7d887f` / `paper` | 3.50∶1 | 4.33∶1 | 3∶1 |

The standard outline sits outside the control with a 4 CSS px offset. Its comparison is against the parent background. On shared buttons, checkboxes and inputs, an additional translucent halo may sit beside that solid outline. The solid outline supplies the required contrast.

## Hover and layered components

| Foreground or stroke / composite surface | Light | Dark | WCAG AA minimum |
| --- | ---: | ---: | ---: |
| Primary text on 90% primary fill over paper | 7.69∶1 | 8.28∶1 | 4.5∶1 |
| Primary text on 90% primary fill over a surface | 7.59∶1 | 8.44∶1 | 4.5∶1 |
| Danger text on 90% danger fill over paper | 6.34∶1 | 7.01∶1 | 4.5∶1 |
| Danger text on 90% danger fill over a surface | 6.25∶1 | 7.06∶1 | 4.5∶1 |
| Secondary text on 80% tint over a surface | 11.87∶1 | 10.58∶1 | 4.5∶1 |
| Alert description at 80% error over a surface | 4.98∶1 | 5.88∶1 | 4.5∶1 |
| Remove-passkey icon or focused destructive menu label on 10% error over a surface | 6.62∶1 | 6.73∶1 | 4.5∶1 for the label |

## Corrections and direct browser checks

Chromium 159 computed colors on the local `/shop` route in light and dark on 30 November 2026. Keyboard focus was moved to the language and theme controls, footer and filter disclosure. The visible masthead theme button selected the dark theme. The compiled CSS supplied all colors, including those used by the shared component specimens. A second rendered-text scan examined 834 visible text nodes on Home, Shop, the mixed bundle and digital product pages, Login, Register, Cart, Support, Contact and Privacy in both themes. All sampled nodes met their applicable text threshold. Separate checks covered placeholders, controls and pseudo-elements. The following findings record the original values and the corresponding fixes.

| Foreground or stroke / composite surface | Light | Dark | WCAG AA minimum |
| --- | ---: | ---: | ---: |
| Original focus color on forest | 1.71∶1 | 6.04∶1 | 3∶1 |
| Original white label on a solid error button | 7.80∶1 | 1.67∶1 | 4.5∶1 |
| Original storefront field border on paper | 1.45∶1 | 2.15∶1 | 3∶1 |
| Original field border against a panel | 1.53∶1 | 1.88∶1 | 3∶1 |
| Original field border against cream | 1.33∶1 | 1.73∶1 | 3∶1 |
| Original field border against tint | 1.29∶1 | 1.55∶1 | 3∶1 |
| Original 50% ink catalog placeholder on paper | 2.90∶1 | 4.58∶1 | 4.5∶1 |
| Original disclosure outline at 50% focus over paper | 2.18∶1 | 3.29∶1 | 3∶1 |
| Original destructive menu focus over a popover surface (10% error in light, 40% in dark) | 6.62∶1 | 3.29∶1 | 4.5∶1 |

- The original forest focus indicator failed in light. The context override on `.bc-top`, `.bc-footer` and the highlighted `.ops-panel` supplies gold. Chromium reported a solid 3 CSS px gold outline on both the masthead button and the footer link in each theme.
- The original filled destructive button failed in dark. The shared `button.tsx` and `badge.tsx` filled variants now use `text-on-error`. The badge also uses a solid fill in dark. A signed-in synthetic customer's Profile settings displayed #ffffff on #942d38 in light and #1d302a on #ffb5be in dark on the actual Delete Account button. Existing standalone error labels retain their distinct error foreground.
- Storefront form controls and the global search now use `field-edge`. The revised shop input and select outline measured 3.46∶1 in light and 5.37∶1 in dark against the surrounding paper. In the global search, the same outline also clears 3∶1 against its cream fill.
- Catalog input placeholders use solid `muted`. On the production-built shop page the placeholder measured 6.15∶1 in light and 9.07∶1 in dark. The filter disclosure now has a solid 3 CSS px focus indicator, measuring 5.94∶1 in light and 9.03∶1 in dark.
- `dropdown-menu.tsx` applies a 10% error overlay to the focused destructive item in both themes. A focused component specimen on the popover surface confirmed 6.62∶1 in light and 6.73∶1 in dark. The shared variant is available to future dropdowns.

## Decorative surfaces

| Usage | Foreground / background | Light | Dark | WCAG AA minimum |
| --- | --- | ---: | ---: | ---: |
| Section separators, card and photo frames, timeline connector | `rule` / `paper` | 1.45∶1 | 2.15∶1 | Decorative |
| Section separators, card and photo frames, timeline connector | `rule` / `surface` | 1.53∶1 | 1.88∶1 | Decorative |
| Section separators, card and photo frames, timeline connector | `rule` / `cream` | 1.33∶1 | 1.73∶1 | Decorative |
| Section separators, card and photo frames, timeline connector | `rule` / `tint` | 1.29∶1 | 1.55∶1 | Decorative |
| Editorial accent rule beside a text label | `gold` / `paper` | 1.68∶1 | 9.03∶1 | Decorative |
| Gold border on the forest feature seal | `gold` / `forest` | 6.04∶1 | 6.04∶1 | Decorative |
| Outline around the footer demo label | `field-edge` / `forest` | 2.93∶1 | 3.59∶1 | Decorative |

The seal and logo lettering have opaque backgrounds. The gallery photograph carries its own visible caption. Modal overlays and elevation shadows sit behind opaque dialog content. Disabled buttons are outside the AA contrast requirement for active components.
