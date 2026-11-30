import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
const evidence = process.argv[2];
const origin = new URL(
    process.env.BIRRCART_METRICS_ORIGIN || 'http://127.0.0.1:8042',
);
if (!evidence || origin.hostname !== '127.0.0.1')
    throw Error('Use a loopback origin and supply an evidence directory.');
await mkdir(evidence, { recursive: true });
const browser = await chromium.launch();
const report = [];
try {
    for (const motion of ['no-preference', 'reduce']) {
        const context = await browser.newContext({
            viewport: { width: 390, height: 844 },
            reducedMotion: motion,
        });
        const page = await context.newPage();
        await page.goto(origin.href);
        await page.evaluate(() => document.fonts.ready);
        const narrative = page.locator('.bc-cinema-copy');
        if (await narrative.count() !== 1) throw Error('Expected the studio homepage');
        const supported = await page.evaluate(
            () =>
                CSS.supports('animation-timeline', 'view()') &&
                CSS.supports('animation-range', 'exit'),
        );
        const samples = [];
        for (const target of [0, 280]) {
            await page.evaluate(
                (y) => window.scrollTo({ top: y, behavior: 'instant' }),
                target,
            );
            if (target > 0 && motion === 'no-preference') {
                await page.waitForFunction(() => Boolean(document.querySelector('.bc-cinema-copy')?.style.transform));
            }
            await page.waitForTimeout(120);
            const state = await page.evaluate(() => {
                const photo = document.querySelector('.bc-offer-exposure');
                return {
                    scroll: scrollY,
                    photo: getComputedStyle(photo).transform,
                    animation: getComputedStyle(photo).animationName,
                    narrative: document.querySelector('.bc-cinema-copy').style.transform,
                    heading: document.querySelector('h1')?.innerText,
                };
            });
            samples.push(state);
            await page.screenshot({
                path: path.join(
                    evidence,
                    'hero-' + motion + '-' + target + '.jpg',
                ),
                type: 'jpeg',
                quality: 72,
            });
        }
        const categoryButtons = page.locator('.bc-departments button');
        const strip = page.locator('.bc-departments ul').first();
        let keyboardAdvance = false;
        if (
            (await categoryButtons.count()) === 2 &&
            (await categoryButtons.last().isVisible())
        ) {
            await categoryButtons.last().focus();
            const before = await strip.evaluate((el) => el.scrollLeft);
            await page.keyboard.press('Enter');
            await page.waitForTimeout(100);
            keyboardAdvance =
                (await strip.evaluate((el) => el.scrollLeft)) > before;
        }
        report.push({
            motion,
            supported,
            samples,
            categoryButtons: await categoryButtons.count(),
            keyboardAdvance,
        });
        await context.close();
    }
} finally {
    await browser.close();
}
await writeFile(
    path.join(evidence, 'motion.json'),
    JSON.stringify(report, null, 2) + '\n',
);
for (const row of report) {
    const [first, last] = row.samples;
    if (!first.heading || !last.heading || !row.keyboardAdvance)
        throw Error('Heading or keyboard category navigation failed');
    if (
        row.motion === 'reduce' &&
        (first.animation !== 'none' || first.photo !== last.photo || last.narrative !== '')
    )
        throw Error('Reduced-motion fallback differs while scrolling');
    if (
        row.motion === 'no-preference' &&
        (last.narrative === '' || (row.supported && first.photo === last.photo))
    )
        throw Error('Supported hero timeline failed to advance');
}
console.log('Both motion preferences and keyboard category navigation passed.');
