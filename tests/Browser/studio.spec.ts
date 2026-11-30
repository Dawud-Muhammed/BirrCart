import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });

test('the featured pack loads its film on request and restores focus after the 3D viewer', async ({ page }) => {
    const mediaRequests: string[] = [];
    page.on('request', request => {
        if (/studio-notes-film|StudioPackScene-/.test(request.url())) mediaRequests.push(request.url());
    });
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('The Studio Desk Pack');
    expect(mediaRequests).toEqual([]);

    const video = page.locator('#bc-studio-film');
    await page.getByRole('button', { name: 'Play film' }).click();
    await expect(page.getByRole('button', { name: 'Pause film' })).toBeVisible();
    await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(0);
    expect(mediaRequests.some(url => url.includes('studio-notes-film-phone.mp4'))).toBe(true);

    const openScene = page.getByRole('button', { name: 'View in 3D' });
    await openScene.click();
    const viewer = page.getByRole('dialog');
    await expect(viewer).toBeVisible();
    await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.paused)).toBe(true);
    await expect(viewer.locator('.bc-pack-stage')).toBeVisible();
    expect(mediaRequests.some(url => url.includes('StudioPackScene-'))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(viewer).toBeHidden();
    await expect(openScene).toBeFocused();
    await expect(page.getByRole('link', { name: 'Shop the pack', exact: true })).toHaveAttribute('href', '/products/studio-desk-pack');
});

test('the viewer shows the actual pack photo when the renderer is unavailable', async ({ page }) => {
    await page.addInitScript(() => {
        const prototype = HTMLCanvasElement.prototype;
        prototype.getContext = new Proxy(prototype.getContext, {
            apply(target, canvas, args) {
                return args[0] === 'webgl2' ? null : Reflect.apply(target, canvas, args);
            },
        });
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'View in 3D' }).click();
    const viewer = page.getByRole('dialog');
    await expect(viewer.getByRole('status')).toHaveText('Showing the pack photo.');
    const photograph = viewer.locator('img');
    await expect(photograph).toHaveAttribute('src', '/images/store/studio-desk-pack.webp');
    await expect.poll(() => photograph.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await viewer.getByRole('button', { name: 'Close' }).click();
    await expect(viewer).toBeHidden();
});
