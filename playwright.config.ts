import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './tests/Browser',
    workers: 1,
    timeout: 150_000,
    expect: {
        timeout: 12_000,
        toHaveScreenshot: { maxDiffPixelRatio: 0.012, animations: 'disabled' },
    },
    use: {
        baseURL: 'http://127.0.0.1:8043',
        browserName: 'chromium',
        channel: 'chromium',
        timezoneId: 'Africa/Addis_Ababa',
        locale: 'en-GB',
        trace: 'off',
        screenshot: 'off',
        reducedMotion: 'reduce',
        launchOptions: process.env.BIRRCART_CHROMIUM
            ? { executablePath: process.env.BIRRCART_CHROMIUM }
            : {},
    },
    webServer: {
        command: 'php artisan serve --no-reload --host=127.0.0.1 --port=8043',
        url: 'http://127.0.0.1:8043/up',
        reuseExistingServer: false,
        timeout: 30_000,
    },
});
