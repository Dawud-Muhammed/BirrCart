import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 } });

const pages = [
    { name: 'home', path: '/', maxKiB: 960, maxRequests: 30 },
    { name: 'digital product', path: '/products/weekly-planner', maxKiB: 860, maxRequests: 24 },
];

for (const { name, path, maxKiB, maxRequests } of pages) {
    test(`cold mobile ${name} fits the first-viewport transfer budget`, async ({ page }) => {
        const network = await page.context().newCDPSession(page);
        await network.send('Network.enable');
        await network.send('Network.setCacheDisabled', { cacheDisabled: true });

        const response = await page.goto(path, { waitUntil: 'networkidle' });
        expect(response?.status()).toBe(200);
        await page.evaluate(() => document.fonts.ready);
        const totals = await page.evaluate(() => {
            const entries = [
                ...performance.getEntriesByType('navigation'),
                ...performance.getEntriesByType('resource'),
            ] as PerformanceResourceTiming[];

            return {
                bytes: entries.reduce((sum, entry) => sum + entry.transferSize, 0),
                requests: entries.length,
            };
        });

        expect(totals.bytes).toBeGreaterThan(0);
        expect(totals.bytes).toBeLessThanOrEqual(maxKiB * 1024);
        expect(totals.requests).toBeLessThanOrEqual(maxRequests);
    });
}
