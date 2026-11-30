import { randomBytes, randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

const mailbox = 'http://127.0.0.1:18026/api/v1';
const shop = 'http://127.0.0.1:8043';

type MailSummary = {
    ID: string;
    To: { Address: string }[];
    Subject: string;
};

async function accountEmailLink(
    email: string,
    subject: string,
    pathname: string,
) {
    let link: string | undefined;

    await expect
        .poll(
            async () => {
                const listing = await fetch(mailbox + '/messages?limit=50');
                if (!listing.ok) return false;
                const { messages } = (await listing.json()) as {
                    messages: MailSummary[];
                };
                const message = messages.find(
                    (m) =>
                        m.Subject === subject &&
                        m.To.some((recipient) => recipient.Address === email),
                );
                if (!message) return false;

                const response = await fetch(
                    mailbox + '/message/' + encodeURIComponent(message.ID),
                );
                if (!response.ok) return false;
                const { HTML } = (await response.json()) as { HTML: string };
                for (const match of HTML.matchAll(/href="([^"]+)"/g)) {
                    const url = new URL(
                        match[1].replaceAll('&amp;', '&'),
                        shop,
                    );
                    if (
                        url.origin === shop &&
                        url.pathname.startsWith(pathname)
                    ) {
                        link = url.href;
                        return true;
                    }
                }
                return false;
            },
            {
                message:
                    'Expected a local account link in the synthetic recipient’s test mailbox',
            },
        )
        .toBe(true);

    return link!;
}

test('a registered customer verifies email, recovers access and returns to their purchased file', async ({
    page,
}) => {
    const email = 'browser-' + randomUUID() + '@example.test';
    const password = randomBytes(24).toString('base64url') + '!7aA';
    const newPassword = randomBytes(24).toString('base64url') + '!7aA';

    await page.goto('/register');
    await page.getByLabel('Name', { exact: true }).fill('Registered Buyer');
    await page.getByLabel('Email address').fill(email);
    await page.locator('input[name="password"]').fill(password);
    await page.locator('input[name="password_confirmation"]').fill(password);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/\/account$/);

    await page.goto('/settings/profile');
    await expect(
        page.getByText('Your email address is unverified.', { exact: false }),
    ).toBeVisible();
    await page.goto(
        await accountEmailLink(
            email,
            'Verify your email address',
            '/email/verify/',
        ),
    );
    await page.goto('/settings/appearance');
    await expect(page).toHaveURL(/\/settings\/appearance$/);
    await expect(
        page
            .getByRole('heading', { name: 'Appearance settings', exact: true })
            .first(),
    ).toBeVisible();

    await page.goto('/products/weekly-planner');
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await page.getByRole('link', { name: /Added .*View cart/ }).click();
    await page.goto('/checkout');
    await expect(page.getByLabel('Full name')).toHaveValue('Registered Buyer');
    await expect(page.getByLabel('Email address')).toHaveValue(email);
    await page.getByRole('button', { name: 'Place order' }).click();
    await page.waitForURL(/\/orders\//);
    const receipt = new URL(page.url()).pathname;
    await page
        .getByRole('button', { name: 'Simulate successful payment' })
        .click();
    await expect(
        page.getByRole('link', { name: 'Weekly Planner.pdf' }),
    ).toBeVisible();

    await page.goto('/account');
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(shop + '/');
    await page.goto('/forgot-password');
    await page.getByLabel('Email address').fill(email);
    await page
        .locator('[data-test="email-password-reset-link-button"]')
        .click();
    await page.goto(
        await accountEmailLink(
            email,
            'Reset your password',
            '/reset-password/',
        ),
    );
    await page.locator('input[name="password"]').fill(newPassword);
    await page.locator('input[name="password_confirmation"]').fill(newPassword);
    await page.getByRole('button', { name: 'Reset password' }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.getByLabel('Email address').fill(email);
    await page.locator('input[name="password"]').fill(newPassword);
    await page.locator('[data-test="login-button"]').click();
    await expect(page).toHaveURL(/\/account$/);
    await expect(
        page.getByRole('heading', { name: 'Orders and downloads' }),
    ).toBeVisible();
    await page
        .locator('a[href="' + receipt + '"]')
        .first()
        .click();
    await expect(page).toHaveURL(shop + receipt);
    await expect(
        page.getByRole('link', { name: 'Weekly Planner.pdf' }),
    ).toBeVisible();
});
