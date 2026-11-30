import { expect, test } from '@playwright/test';

test('the featured pack shows its actual contents and links directly to the product', async ({
    page,
}) => {
    await page.goto('/');
    const hero = page.locator('.bc-feature');
    await expect(hero.getByRole('heading', { level: 1 })).toHaveText(
        'The Studio Desk Pack',
    );
    await expect(hero.getByRole('list')).toContainText('Weekly Planner');
    await expect(hero.getByRole('list')).toContainText('Studio Notes');
    const preview = hero.getByRole('img', { name: 'Weekly Planner' });
    await expect(preview).toBeVisible();
    await expect
        .poll(() =>
            preview.evaluate((el) => (el as HTMLImageElement).naturalWidth),
        )
        .toBeGreaterThan(0);
    const action = hero.getByRole('link');
    await expect(action).toHaveCount(1);
    await action.click();
    await expect(page).toHaveURL(/\/products\/studio-desk-pack$/);
});
