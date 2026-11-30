import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const origin = new URL(process.env.BIRRCART_METRICS_ORIGIN || "http://127.0.0.1:8042");
if (origin.hostname !== "127.0.0.1" || !process.argv[2])
    throw Error("Pass an output JSON filename and use a loopback storefront.");
const extension = fileURLToPath(new URL("./zoom-driver", import.meta.url));
const context = await chromium.launchPersistentContext("", {
    channel: "chromium",
    headless: true,
    args: ["--disable-extensions-except=" + extension, "--load-extension=" + extension],
    viewport: null,
    colorScheme: "light",
});
try {
    const page = context.pages()[0] || (await context.newPage());
    const cdp = await context.newCDPSession(page);
    const { windowId } = await cdp.send("Browser.getWindowForTarget");
    await cdp.send("Browser.setWindowBounds", { windowId, bounds: { width: 1450, height: 1000 } });
    const worker =
        context.serviceWorkers()[0] ||
        (await context.waitForEvent("serviceworker", { timeout: 10000 }));
    const results = [];
    for (const lang of ["en", "am"])
        for (const route of ["/", "/products/weekly-planner", "/shop", "/cart", "/login"]) {
            await page.goto(new URL(route, origin).href);
            await page.waitForLoadState("networkidle");
            if ((await page.locator("html").getAttribute("lang")) !== lang) {
                await page
                    .getByRole("button", { name: lang === "am" ? "አማርኛ" : "English", exact: true })
                    .click();
                await page.waitForFunction((lang) => document.documentElement.lang === lang, lang);
            }
            for (const level of [1, 2, 4]) {
                const actual = await worker.evaluate(
                    async ({ level, host }) => {
                        const tabs = await chrome.tabs.query({ url: "http://" + host + "/*" });
                        await chrome.tabs.setZoom(tabs[0].id, level);
                        return chrome.tabs.getZoom(tabs[0].id);
                    },
                    { level, host: origin.host },
                );
                await page.waitForTimeout(180);
                const sample = await page.evaluate(async () => {
                    const rail = document.querySelector('#store-categories');
                    let categoryFocusFailures = 0;
                    if (rail && rail.scrollWidth > rail.clientWidth) {
                        const previous = rail.scrollLeft;
                        for (const link of rail.querySelectorAll('a[href]')) {
                            link.focus();
                            await new Promise(resolve=>setTimeout(resolve,220));
                            const target=link.getBoundingClientRect(), region=rail.getBoundingClientRect();
                            if(target.left<region.left-1 || target.right>region.right+1) categoryFocusFailures++;
                        }
                        rail.scrollTo({left:previous,behavior:'instant'});
                    }
                    const selectors =
                        "main button, main a[href], header button, header a[href], main input, main select";
                    return {
                        categoryFocusFailures,
                        width: innerWidth,
                        pageWidth: document.documentElement.scrollWidth,
                        lang: document.documentElement.lang,
                        clipped: [...document.querySelectorAll(selectors)]
                            .filter((el) => {
                                if (
                                    !el.offsetWidth ||
                                    el.closest(
                                        "[hidden], [inert], [aria-hidden=true], [data-viewport-scroll]",
                                    )
                                )
                                    return false;
                                const r = el.getBoundingClientRect();
                                const scroller = el.parentElement?.closest(".bc-category-strip, #store-categories");
                                return !scroller && (r.left < -1 || r.right > innerWidth + 1);
                            })
                            .map(
                                (el) =>
                                    el.getAttribute("aria-label") ||
                                    el.textContent.trim().slice(0, 45) ||
                                    el.tagName,
                            )
                            .slice(0, 12),
                    };
                });
                results.push({ route, wantedLanguage: lang, factor: actual, ...sample });
            }
        }
    await writeFile(process.argv[2], JSON.stringify(results, null, 1) + "\n");
    const failed = results.filter(
        (s) => s.pageWidth > s.width + 1 || s.lang !== s.wantedLanguage || s.clipped.length || s.categoryFocusFailures,
    );
    console.log(
        "Browser zoom samples",
        results.length,
        "with reflow, language or clipping findings",
        failed.length,
    );
    for (const row of failed) console.log(JSON.stringify(row));
    if (failed.length) process.exitCode = 1;
} finally {
    await context.close();
}
