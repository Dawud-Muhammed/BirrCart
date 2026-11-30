# Requests outside the presentation scope

| Owner decision | Affected experience | What the redesign can do now |
|---|---|---|
| Approve a separate change to reference shared style assets in the standalone Blade error layout | 403, 404, 419, 429, 500 and 503 pages | These responses contain inline CSS and have no JavaScript or link to the application stylesheet. The owner’s scope excludes `resources/views`. Preserve their working bilingual messages and include them in the audit. |
| Set the application locale before handling an unmatched route | Site-wide 404 in Amharic | All six Amharic combinations for the missing page still received English HTML. Shared React cannot intervene before this response. |
| Supply approved product photographs for each real SKU and final service artwork | Catalog and the weekly offer | Show the configured catalog image. Distinguish editorial photography, synthetic sample imagery and genuinely public product previews. Keep purchased files private. |

No change to payment, privacy, delivery or refund policy wording is proposed.
