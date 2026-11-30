# Supplemental business states

The compiled frontend passed 96 checks across eight states. Each gallery shows English and Amharic in light and dark at 390, 768 and 1440 CSS pixels. Every run also checked the document language, effective theme, horizontal overflow and browser exceptions. [Per-viewport evidence](screens/edge-states/matrix.json)

| State | What passed in the browser |
|---|---|
| [Sold-out physical product](screens/edge-states/sold-out.webp) | With stock set to zero, the product showed its localized out-of-stock status and disabled the purchase button. |
| [Quantity limit in the bag](screens/edge-states/cart-cap.webp) | At 99 units, the quantity was visible, the increase control was disabled, and the decrease control remained enabled. |
| [Expired promotion](screens/edge-states/expired-offer.webp) | With the current selling price restored to the regular price, the product showed one price. There was no crossed-out price or countdown. |
| [Public Spin switched off](screens/edge-states/spin-off.webp) | The homepage rendered with the public Spin flag off. No Spin link appeared in the page, including the footer and menu. |
| [Public Spin guest gate](screens/edge-states/spin-guest.webp) | With the program enabled and no signed-in user, the guest saw the sign-in link. The page exposed no form for submitting a draw. |
| [Unconfigured payment methods](screens/edge-states/payment-unconfigured.webp) | A positive total and an empty methods list produced the localized availability message, no payment radios, and a disabled place-order action. |
| [Manual and sandbox payment methods](screens/edge-states/payment-options.webp) | The screen showed both configured labels, including owner review for the transfer and no money movement for the demo. No Chapa option appeared. |
| [Editor validation and retained input](screens/edge-states/editor-invalid.webp) | After one submitted zone form received a validation error, the editor remained open. The error was announced, the entered zone name and 12.50 fee remained visible, and Save was available for a correction. |

## How the evidence was produced

The fixture loads the local production JavaScript, stylesheet, fonts and images through Playwright. It supplies synthetic Inertia page props, a local quote response and a simulated editor validation response. It intercepts every browser request. There are no merchant credentials, customer records or real payment transactions in the evidence. Run it from the repository root after the client build with `node tests/Browser/visual/edge-states.mjs`. [Fixture](../../tests/Browser/visual/edge-states.mjs)

The expired-promotion example uses the regular price that the server passes after the offer ends. The browser check measures what the customer sees after that change. Server scheduling, stock enforcement and public Spin authorization are covered separately by the repository’s feature tests. The editor example verifies form retention in response to validation. [Storefront scheduling tests](../../tests/Feature/StorefrontTest.php) · [Order and stock tests](../../tests/Feature/CommerceOrderTest.php) · [Program authorization tests](../../tests/Feature/ManagementProgramsTest.php)
