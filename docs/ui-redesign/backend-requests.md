# Requests outside the presentation scope

| Owner decision | Affected experience | What the redesign can do now |
|---|---|---|
| Approve a separate change to reference shared style assets in the standalone Blade error layout | 403, 404, 419, 429, 500 and 503 pages | These responses contain inline CSS and have no JavaScript or link to the application stylesheet. The owner’s scope excludes `resources/views`. Preserve their working bilingual messages and include them in the audit. |
| Set the application locale before handling an unmatched route | Site-wide 404 in Amharic | All six Amharic combinations for the missing page still received English HTML. Shared React cannot intervene before this response. |
| Supply approved product photographs for each real SKU and final service artwork | Catalog and the weekly offer | Show the configured catalog image. Distinguish editorial photography, synthetic sample imagery and genuinely public product previews. Keep purchased files private. |
| Supply an original timestamp or a server-localized age for passkeys | Account security | The current props contain the rendered age strings for creation and last use. The surrounding labels follow the UI language. A browser or device can also supply its own passkey failure text. |
| Localize any remaining provider or validation messages at their source | Server validation, underlying authentication and operational audit text | The interface translates known messages, keeps all other error details visible, and preserves owner-entered history. |

No change to payment, privacy, delivery or refund policy wording is proposed.
