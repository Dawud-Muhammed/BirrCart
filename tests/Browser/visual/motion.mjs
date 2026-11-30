import { chromium, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const output = process.argv[2];
const origin = new URL(
    process.env.BIRRCART_METRICS_ORIGIN || 'http://127.0.0.1:8042',
);
if (!output || origin.hostname !== '127.0.0.1')
    throw Error('Use a loopback origin and provide an evidence directory.');
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
const report = [];
try {
    for (const reducedMotion of ['no-preference', 'reduce']) {
        for (const route of ['/', '/shop']) {
            const page = await browser.newPage({
                viewport: { width: 390, height: 844 },
                reducedMotion,
            });
            await page.goto(new URL(route, origin).href, {
                waitUntil: 'networkidle',
            });
            await page.evaluate(() => document.fonts.ready);
            const card = page.locator('main .bc-product-card').last();
            if (reducedMotion === 'no-preference') {
                await expect(card).toHaveAttribute('data-scroll-entrance', 'ready');
            }
            await expect(card).toBeVisible();
            await card.scrollIntoViewIfNeeded();
            if (reducedMotion === 'no-preference') {
                await expect(card).toHaveAttribute(
                    'data-scroll-entrance',
                    'shown',
                );
            } else {
                await expect(card).not.toHaveAttribute(
                    'data-scroll-entrance',
                    'shown',
                );
            }
            const item = card.getByRole('link');
            await item.focus();
            await expect(item).toBeFocused();
            const href = await item.getAttribute('href');
            await page.keyboard.press('Enter');
            await expect(page).toHaveURL(new URL(href, origin).href);
            await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
            report.push({ route, reducedMotion, product: href });
            await page.close();
        }
    }
} finally {
    await browser.close();
}
await writeFile(
    path.join(output, 'motion.json'),
    JSON.stringify(report, null, 2) + '\n',
);
console.log(
    'Homepage and catalog scrolled and opened product links with both motion preferences.',
);
