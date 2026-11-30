import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { formatAddis } from '../../resources/js/components/store/format';

type Login = { email: string; password: string; recovery: string | null };

async function signIn(page: Page, account: Login) {
    await page.goto('/login');
    await page.locator('input[name=email]').fill(account.email);
    await page.locator('input[name=password]').fill(account.password);
    await page.locator('button[type=submit][data-test="login-button"]').click();
    if (account.recovery) {
        await page
            .getByRole('button', { name: /using a recovery code/i })
            .click();
        await page.locator('input[name=recovery_code]').fill(account.recovery);
        await page
            .getByRole('button', { name: 'Continue', exact: true })
            .click();
    }
    await expect(page).toHaveURL(/\/account$/);
}

async function setLanguage(page: Page, lang: 'en' | 'am') {
    await page.getByRole('button', {
        name: lang === 'am' ? 'አማርኛ' : 'English',
        exact: true,
    }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await page.evaluate(() => document.fonts.ready);
}

async function fits(page: Page) {
    expect(
        await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth + 1,
        ),
    ).toBe(true);
}

async function applyTheme(page: Page, theme: 'dark' | 'light') {
    await page.emulateMedia({ colorScheme: theme });
    await expect
        .poll(() =>
            page
                .locator('html')
                .evaluate((el) => el.classList.contains('dark')),
        )
        .toBe(theme === 'dark');
    await page.evaluate(async () => {
        await document.fonts.ready;
    });
}

test('a referred mobile order unlocks the file and reaches delivered through separate workspaces', async ({
    browser,
    baseURL,
}) => {
    const accounts = JSON.parse(
        execFileSync('php', ['tests/Browser/fixtures.php'], {
            encoding: 'utf8',
        }),
    ) as Record<string, Login>;
    const makeContext = () =>
        browser.newContext({
            baseURL,
            viewport: { width: 390, height: 844 },
            reducedMotion: 'reduce',
            timezoneId: 'Africa/Addis_Ababa',
        });
    const affiliateSession = await makeContext();
    const affiliate = await affiliateSession.newPage();
    await signIn(affiliate, accounts.customer);
    await affiliate.goto('/affiliate-program');
    await affiliate.getByRole('checkbox').check();
    await affiliate.getByRole('button', { name: 'Apply to join' }).click();
    await expect(
        affiliate.getByText('Pending review', { exact: true }),
    ).toBeVisible();
    const ownerSession = await makeContext();
    let owner = await ownerSession.newPage();
    await signIn(owner, accounts.owner);
    await owner.goto('/owner/manage/affiliates');
    await owner
        .getByRole('button', { name: 'Review', exact: true })
        .first()
        .click();
    await owner.getByLabel('Application decision').selectOption('approved');
    await owner
        .getByRole('button', { name: 'Save changes', exact: true })
        .click();
    await expect(
        owner.locator('article').getByText('approved', { exact: true }).first(),
    ).toBeVisible();
    await affiliate.reload();
    const referral = await affiliate.locator('input[readonly]').inputValue();
    await affiliate.close();
    const buyer = await (await makeContext()).newPage();
    await buyer.goto(referral);
    await buyer.goto('/products/studio-desk-pack');
    await buyer.getByRole('button', { name: 'Add to cart' }).click();
    await buyer.getByRole('link', { name: /Added .*View cart/ }).click();
    await buyer.goto('/checkout');
    await buyer.getByLabel('Full name').fill('Synthetic Buyer');
    await buyer.getByLabel('Email address').fill('guest@example.test');
    const area = buyer.getByLabel('Delivery area');
    await area.selectOption('outside');
    await expect(buyer.getByRole('alert')).toContainText('outside');
    await area.selectOption({ label: 'Bole · 85 ETB' });
    await buyer.getByLabel('Delivery phone').fill('0911000000');
    await buyer
        .getByLabel('Delivery address and landmark')
        .fill('Demo address, Bole');
    await expect(buyer.getByText('625 ETB', { exact: true })).toBeVisible();
    await fits(buyer);
    await buyer.getByRole('button', { name: 'Place order' }).click();
    await buyer.waitForURL(/\/orders\//);
    const ref = new URL(buyer.url()).pathname.split('/').at(-1)!;
    await expect(buyer.getByText(/pending payment|awaiting payment/i).first()).toBeVisible();
    await expect(
        buyer.getByRole('link', { name: 'Weekly Planner.pdf' }),
    ).toHaveCount(0);
    await buyer
        .getByRole('button', { name: 'Simulate successful payment' })
        .click();
    await expect(buyer.getByText(/payment verified|verified payment|^verified$/i).first()).toBeVisible();
    const download = buyer.waitForEvent('download');
    await buyer.getByRole('link', { name: 'Weekly Planner.pdf' }).click();
    const file = await (await download).path();
    expect((await readFile(file!)).subarray(0, 5).toString()).toBe('%PDF-');
    await owner.goto('/owner/orders/' + ref);
    await owner
        .getByLabel('Delivery staff')
        .selectOption({ label: 'Delivery Demo' });
    await owner.getByRole('button', { name: 'Save assignment' }).click();
    await expect(
        owner.getByText('Ready for delivery', { exact: true }).first(),
    ).toBeVisible();
    // Open the saved order without mutation feedback or prior scroll history.
    await owner.close();
    owner = await ownerSession.newPage();
    await owner.goto('/owner/orders/' + ref);
    await expect(owner.locator('dd.ops-ref')).toHaveText(ref);
    for (const width of [390, 768, 1024, 1440]) {
        await owner.setViewportSize({
            width,
            height: width === 1024 ? 768 : 900,
        });
        await owner.evaluate(() =>
            window.scrollTo({ top: 0, behavior: 'instant' }),
        );
        await expect(
            owner.getByRole('heading', { name: 'Order details' }),
        ).toBeInViewport();
        await fits(owner);
        if (width !== 390 && width !== 1440) continue;

        for (const theme of ['light', 'dark'] as const) {
            await applyTheme(owner, theme);
            for (const lang of ['en', 'am'] as const) {
                const suffix = lang === 'am' ? '-am' : '';
                if (lang === 'am') await setLanguage(owner, lang);
                await fits(owner);
                // Different ULIDs wrap at different points in Google Sans on a phone.
                // Use a fixed example in the screenshot after checking the actual order reference.
                await owner.locator('.ops-ref').evaluateAll((references, orderReference) => {
                    for (const element of references) {
                        for (const node of element.childNodes) {
                            if (node.nodeType === Node.TEXT_NODE && node.textContent) {
                                node.textContent = node.textContent.replace(orderReference, 'BC-01J2YF86CRK6P18XZQMXKV0YTN');
                            }
                        }
                    }
                }, ref);
                // Keep the localized date at a fixed width across runs and CI time zones.
                await owner.locator('time').evaluateAll((timestamps, displayedDate) => {
                    for (const element of timestamps) element.textContent = displayedDate;
                }, formatAddis('2026-11-19T08:45:00Z', lang));
                await expect(owner).toHaveScreenshot(
                    'owner-order-' + width + '-' + theme + suffix + '.png',
                    {
                        mask: [
                            owner.locator('.ops-panel small'),
                            owner.getByText(/^Last checked ·/),
                            owner
                                .locator('.ops-panel li p')
                                .filter({ hasText: /^— → \d+$/ }),
                        ],
                    },
                );
            }
            await setLanguage(owner, 'en');
        }
    }
    await owner.context().close();
    const staff = await (await makeContext()).newPage();
    await signIn(staff, accounts.delivery);
    await staff.goto('/delivery');
    await staff.getByRole('button', { name: 'Start delivery' }).click();
    await staff.getByRole('button', { name: 'Confirm delivered' }).click();
    await expect(staff.getByText('No current assignments')).toBeVisible();
    await staff.context().close();
    await buyer.reload();
    await expect(
        buyer.getByText('Delivered', { exact: true }).first(),
    ).toBeVisible();
    await buyer.context().close();
    const affiliateDashboard = await affiliateSession.newPage();
    await affiliateDashboard.goto('/affiliate-program');
    await expect(
        affiliateDashboard.getByText('27 ETB', { exact: true }),
    ).toBeVisible();
    await affiliateSession.close();
});

test('storefront first HTML, themes, keyboard, translations and responsive layouts', async ({
    page,
    request,
}) => {
    const html = await request.get('/');
    expect(html.status()).toBe(200);
    expect(await html.text()).toMatch(/<h1[^>]*>The Studio Desk Pack<\/h1>/);
    expect(html.headers()['x-robots-tag']).toContain('noindex');
    const slow = await page.context().newCDPSession(page);
    await slow.send('Network.enable');
    await slow.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 120,
        downloadThroughput: 200000,
        uploadThroughput: 100000,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
    await page.getByRole('button', { name: 'አማርኛ' }).click();
    await expect(page.locator('main h1')).toContainText('ስቱዲዮ');
    await expect(page.locator('html')).toHaveAttribute('lang', 'am');
    await page.getByRole('button', { name: 'English' }).click();
    await expect(page.locator('main h1')).toHaveText('The Studio Desk Pack');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await slow.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 0,
        downloadThroughput: -1,
        uploadThroughput: -1,
    });
    for (const url of ['/', '/products/weekly-planner']) {
        for (const width of [320, 390, 768, 1024, 1440]) {
            await page.setViewportSize({
                width,
                height: width === 1024 ? 768 : 900,
            });
            await page.goto(url);
            await fits(page);
            if (width === 390 || width === 1440)
                for (const theme of ['light', 'dark'] as const) {
                    await applyTheme(page, theme);
                    const issues = await new AxeBuilder({ page })
                        .withTags([
                            'wcag2a',
                            'wcag2aa',
                            'wcag21a',
                            'wcag21aa',
                            'wcag22a',
                            'wcag22aa',
                        ])
                        .analyze();
                    expect(
                        issues.violations.map((v) => [
                            v.id,
                            v.nodes.map((n) => n.target),
                        ]),
                        `${url} at ${width}px in ${theme} mode must pass WCAG A and AA rules`,
                    ).toEqual([]);
                    const tree = await page.locator('main').ariaSnapshot();
                    expect(tree).toMatch(/heading .*level=1/);
                    for (const lang of ['en', 'am'] as const) {
                        const suffix = lang === 'am' ? '-am' : '';
                        if (lang === 'am') await setLanguage(page, lang);
                        await fits(page);
                        await expect(page).toHaveScreenshot(
                            (url === '/' ? 'home' : 'digital') +
                                '-' +
                                width +
                                '-' +
                                theme +
                                suffix +
                                '.png',
                        );
                    }
                    await setLanguage(page, 'en');
                }
        }
    }
});

test('department search works from the phone header and missing pages keep the chosen language', async ({ page, browser }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const search = page.getByRole('search');
    await search.getByRole('combobox').selectOption('digital');
    await search.getByRole('searchbox').fill('weekly planner');
    await search.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(page.locator('.bc-product-card')).toHaveCount(1);
    await expect(page.locator('.bc-product-card')).toContainText('Weekly Planner');
    const result = new URL(page.url());
    expect(result.pathname).toBe('/search');
    expect(result.searchParams.get('kind')).toBe('digital');
    expect(result.searchParams.get('q')).toBe('weekly planner');

    await setLanguage(page, 'am');
    expect(new URL(page.url()).searchParams.get('q')).toBe('weekly planner');
    const missing = await page.request.get('/missing-catalog-page');
    expect(missing.status()).toBe(404);
    expect(await missing.text()).toContain('<html lang="am"');

    const noScript = await browser.newContext({ javaScriptEnabled: false, colorScheme: 'dark' });
    try {
        await noScript.addCookies(await page.context().cookies());
        const errorPage = await noScript.newPage();
        await errorPage.goto(new URL('/missing-catalog-page', page.url()).href);
        await expect(errorPage.locator('html')).toHaveAttribute('lang', 'am');
        await expect(errorPage.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
        await errorPage.getByRole('link', { name: 'English', exact: true }).click();
        await expect(errorPage.locator('html')).toHaveAttribute('lang', 'en');
        await errorPage.goto(new URL('/support', page.url()).href);
        await expect(errorPage.locator('html')).toHaveAttribute('lang', 'en');
    } finally {
        await noScript.close();
    }
});

test('switching languages keeps drafts, validation messages and the current URL', async ({ page }) => {
    await page.goto('/login?from=account#main-store');
    const email = page.locator('input[name=email]');
    const password = page.locator('input[name=password]');
    await email.fill('language-check@example.test');
    await password.fill('unsent-language-check');
    await setLanguage(page, 'am');
    await expect(email).toHaveValue('language-check@example.test');
    await expect(password).toHaveValue('unsent-language-check');
    await expect(page).toHaveURL(/\/login\?from=account#main-store$/);
    await page.locator('[data-test=login-button]').click();
    await expect(page.locator('#login-email-error')).toContainText('ኢሜይሉ');
    await setLanguage(page, 'en');
    await expect(page.locator('#login-email-error')).toHaveText('These credentials do not match our records.');

    await page.goto('/products/studio-desk-pack');
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await page.getByRole('link', { name: /Added .*View cart/ }).waitFor();
    await page.goto('/checkout');
    await page.getByLabel('Full name').fill('Draft Buyer');
    await page.getByLabel('Email address').fill('draft@example.test');
    await page.getByLabel('Delivery area').selectOption('outside');
    await page.getByLabel('Delivery phone').fill('0911000000');
    await page.getByLabel('Delivery address and landmark').fill('Draft address');
    await setLanguage(page, 'am');
    await expect(page.locator('main [autocomplete=name]')).toHaveValue('Draft Buyer');
    await expect(page.locator('main [autocomplete=email]')).toHaveValue('draft@example.test');
    await expect(page.locator('main [autocomplete=tel]')).toHaveValue('0911000000');
    await expect(page.locator('main [autocomplete=street-address]')).toHaveValue('Draft address');
    await expect(page.locator('main select').first()).toHaveValue('outside');
    await expect(page.getByRole('alert')).toContainText('ከማድረሻ ክልላችን');
});
