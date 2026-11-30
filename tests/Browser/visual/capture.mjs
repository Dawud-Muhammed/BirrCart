import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { execFileSync } from "node:child_process";
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const base = new URL(process.env.APP_URL || "");
if (
    base.hostname !== "127.0.0.1" ||
    process.env.APP_ENV !== "testing" ||
    process.env.DB_DATABASE !== "birrcart_ui_audit"
) {
    throw Error(
        "Set APP_ENV=testing, DB_DATABASE=birrcart_ui_audit and APP_URL to the dedicated test origin.",
    );
}
const evidence = process.argv[2];
const raw = process.argv[3];
if (!evidence || !raw) throw Error("Pass evidence and scratch directories.");
const fullPage = process.env.BIRRCART_AUDIT_FULL === "1";
const wanted = new Set(process.argv.slice(4));
const include = (key) => !wanted.size || wanted.has(key);
await mkdir(path.join(evidence, "gallery"), { recursive: true });
await mkdir(raw, { recursive: true });
if (fullPage) await mkdir(path.join(evidence, "full-gallery"), { recursive: true });
const font = execFileSync("fc-match", ["sans", "-f", "%{file}"], { encoding: "utf8" });
const fixturePath = "tests/Browser/visual/catalog-fixtures.php";
const fixture = JSON.parse(execFileSync("php", [fixturePath], { encoding: "utf8" }));
const browser = await chromium.launch();
const testContexts = new Map();
const results = [];
const widths = [
    [390, 844],
    [768, 1024],
    [1440, 900],
];
const languages = ["en", "am"];
const themes = ["light", "dark"];
const limit = 9000;

async function post(page, pathname) {
    const context = page.context();
    const token = (await context.cookies()).find((c) => c.name === "XSRF-TOKEN")?.value;
    if (!token) throw Error("Local test origin has no CSRF cookie");
    const response = await context.request.post(new URL(pathname, base).href, {
        headers: { "X-XSRF-TOKEN": decodeURIComponent(token), Referer: base.href },
        form: {},
        maxRedirects: 0,
    });
    if (![302, 303].includes(response.status()))
        throw Error("Locale switch returned " + response.status());
}
async function login(page, account, challengeOnly = false) {
    await page.goto("/login");
    await page.locator("input[name=email]").fill(account.email);
    await page.locator("input[name=password]").fill(account.password);
    await page.locator("button[type=submit][data-test=login-button]").click();
    if (account.recovery) {
        await page.waitForURL("**/two-factor-challenge");
        if (challengeOnly) return;
        await page.getByRole("button", { name: /using a recovery code/i }).click();
        await page.locator("input[name=recovery_code]").fill(account.recovery);
        await page.getByRole("button", { name: "Continue", exact: true }).click();
    }
    await page.waitForURL("**/account");
}
async function contextFor(profile) {
    if (testContexts.has(profile)) return testContexts.get(profile);
    const context = await browser.newContext({
        baseURL: base.href,
        colorScheme: "light",
        viewport: { width: 390, height: 844 },
        timezoneId: "Africa/Addis_Ababa",
        locale: "en-GB",
        reducedMotion: "reduce",
    });
    const page = await context.newPage();
    page.setDefaultTimeout(limit);
    await page.goto("/");
    if (profile === "challenge") await login(page, fixture.accounts.challenge, true);
    else if (["customer", "delivery", "owner", "unverified"].includes(profile))
        await login(page, fixture.accounts[profile]);
    else if (profile === "bag") {
        await page.goto("/products/studio-desk-pack");
        await page.getByRole("button", { name: "Add to cart" }).click();
        await page.getByRole("link", { name: /Added .*View cart/ }).waitFor();
    } else if (profile === "guest-order") {
        await page.goto(fixture.guestUrl);
        await page.waitForURL("**/orders/" + fixture.orders.guest);
    }
    testContexts.set(profile, page);
    return page;
}

const screens = [];
function screen(id, pathname, profile = "visitor", configure = null) {
    screens.push({ id, pathname, profile, configure });
}
for (const [id, url] of Object.entries({
    home: "/",
    shop: "/shop",
    digital: "/digital-products",
    services: "/services",
    search: "/search?q=planner",
    "search-empty": "/search?q=empty-example-query",
    category: "/shop?category=Stationery",
    bundles: "/shop?kind=bundle",
    physical: "/products/studio-notebook",
    "digital-detail": "/products/weekly-planner",
    service: "/products/brand-starter-session",
    bundle: "/products/studio-desk-pack",
    "cart-empty": "/cart",
    "checkout-empty": "/checkout",
    about: "/about",
    contact: "/contact",
    privacy: "/privacy",
    support: "/support",
    login: "/login",
    register: "/register",
    forgot: "/forgot-password",
    reset: "/reset-password/example-visual-token",
    "affiliate-public": "/affiliate-program",
    "spin-public": "/spin-and-win",
}))
    screen(id, url);
screen("cart", "/cart", "bag");
screen("checkout", "/checkout", "bag", async (page) =>
    page.locator("main select").first().selectOption({ index: 1 }),
);
screen("checkout-outside", "/checkout", "bag", async (page) =>
    page.locator("main select").first().selectOption("outside"),
);
screen("verify-email", "/email/verify", "unverified");
screen("challenge", "/two-factor-challenge", "challenge");
screen("challenge-recovery", "/two-factor-challenge", "challenge", async (page) =>
    page
        .locator("button[type=button]")
        .filter({ hasText: /recovery code|መልሶ|መልሶ ማግኛ|ማገገሚያ/i })
        .last()
        .click(),
);
screen("confirm-password", "/user/confirm-password", "customer");
screen("account", "/account", "customer");
screen("profile", "/settings/profile", "customer");
screen("appearance", "/settings/appearance", "customer");
screen("security", "/settings/security", "customer", async (page, lang) => {
    if (new URL(page.url()).pathname === "/user/confirm-password") {
        await page.locator("input[name=password]").fill(fixture.accounts.customer.password);
        await page.locator("button[data-test=confirm-password-button]").click();
        await page.waitForURL("**/settings/security");
    }
});
screen("order-pending", "/orders/" + fixture.orders.pending, "customer");
screen("order-manual", "/orders/" + fixture.orders.manual, "customer");
screen("order-verified", "/orders/" + fixture.orders.paid, "customer");
screen("guest-order", "/orders/" + fixture.orders.guest, "guest-order");
screen("affiliate-dashboard", "/affiliate-program", "customer");
screen("spin-customer", "/spin-and-win", "customer");
screen("delivery", "/delivery", "delivery");
screen("owner", "/owner", "owner");
screen("operations", "/owner/operations", "owner");
screen("owner-orders", "/owner/orders", "owner");
screen("owner-order", "/owner/orders/" + fixture.orders.paid, "owner");
screen("owner-review", "/owner/orders/" + fixture.orders.manual, "owner");
for (const section of [
    "reports",
    "products",
    "bundles",
    "promotions",
    "files",
    "zones",
    "homepage",
    "affiliates",
    "commissions",
    "prizes",
    "redemptions",
    "settings",
    "staff",
    "history",
    "jobs",
])
    screen("owner-" + section, "/owner/manage/" + section, "owner");
screen("error-403", "/owner", "customer");
screen("error-404", "/does-not-exist-ui-audit");
for (const code of [419, 429, 500, 503]) screen("error-" + code, null, "error");

const filenames = new Map();
async function capture(row, lang) {
    const page = await contextFor(row.profile);
    if (page.lastLocale !== lang && row.profile !== "error") {
        await post(page, "/language/" + lang);
        page.lastLocale = lang;
    }
    const standaloneError = row.id.startsWith("error-");
    const pathname = row.pathname ?? "/__visual-fixture/" + row.id;
    if (row.profile === "error") {
        const html = execFileSync("php", [fixturePath, "error", row.id.slice(6), lang], {
            encoding: "utf8",
        });
        await page.route("**" + pathname, (route) =>
            route.fulfill({ status: Number(row.id.slice(6)), contentType: "text/html; charset=utf-8", body: html }),
        );
    } else if (!standaloneError) {
        const response = await page.goto(pathname, { waitUntil: "domcontentloaded" });
        if (response.status() !== 200) throw Error("Unexpected HTTP " + response.status());
        if (row.configure) await row.configure(page, lang);
        const actual = new URL(page.url()).pathname;
        if (actual !== pathname.split("?")[0])
            throw Error("Unexpected redirect to " + actual.split("/").slice(0, 3).join("/"));
    }
    for (const theme of themes) {
        await page.emulateMedia({ colorScheme: theme });
        // The standalone error template reads the preferred appearance as its document loads.
        if (standaloneError) {
            const response = await page.goto(pathname, { waitUntil: "networkidle" });
            if (response.status() !== Number(row.id.slice(6))) throw Error("Unexpected error-page response");
        }
        await page.locator("h1, main, [role=main]").first().waitFor({ state: "attached" });
        await page.evaluate(() => document.fonts.ready);
        for (const [width, height] of widths) {
            await page.setViewportSize({ width, height });
            await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
            await page.evaluate(
                () =>
                    new Promise((resolve) =>
                        requestAnimationFrame(() => requestAnimationFrame(resolve)),
                    ),
            );
            const measured = await page.evaluate(() => ({
                overflow: document.documentElement.scrollWidth - innerWidth,
                lang: document.documentElement.lang,
                title:
                    document
                        .querySelector("h1")
                        ?.innerText?.trim()
                        .slice(0, 120)
                        .replace(/BC-[A-Z0-9]{26}/g, "[sample order]") || "",
                mode: document.documentElement.classList.contains("dark") ? "dark" : "light",
                background: getComputedStyle(
                    document.querySelector("main")?.closest(".bc-store") || document.body,
                ).backgroundColor,
                rootBackground: getComputedStyle(document.documentElement).backgroundColor,
            }));
            if (measured.lang !== lang || measured.mode !== theme) {
                throw Error(`Expected ${lang}/${theme}, rendered ${measured.lang}/${measured.mode}`);
            }
            if (width === 390 && theme === "light" && process.env.BIRRCART_AUDIT_AXE === "1") {
                measured.controlLabels = await page.evaluate(() => {
                    const nodes = [
                        ...document.querySelectorAll(
                            'main button,main a,main input,main select,main textarea,main summary,main [role="tab"]',
                        ),
                    ];
                    const names = nodes
                        .filter(
                            (node) =>
                                node.getClientRects().length &&
                                !node.closest("[hidden],[inert],[aria-hidden=true]"),
                        )
                        .map((node) => {
                            const label =
                                node.getAttribute("aria-label") ||
                                node.getAttribute("placeholder") ||
                                (node.matches('button,a,summary,[role="tab"]')
                                    ? node.textContent
                                    : node.labels?.[0]?.firstChild?.textContent) ||
                                "";
                            return label
                                .replace(/BC-[A-Z0-9]{26}/g, "[sample order]")
                                .replace(/\s+/g, " ")
                                .trim()
                                .slice(0, 70);
                        })
                        .filter(Boolean);
                    return [...new Set(names)];
                });
            }
            if (process.env.BIRRCART_AUDIT_AXE === "1" && width === 390) {
                measured.smallControls = await page.evaluate(() => {
                    const candidates = [
                        ...document.querySelectorAll(
                            'a[href], button, input, select, textarea, summary, [role="tab"]',
                        ),
                    ];
                    return candidates
                        .filter((el) => {
                            if (
                                !el.getClientRects().length ||
                                el.matches(":disabled, [type=hidden], [aria-hidden=true]")
                            )
                                return false;
                            if (el.closest("[inert], [hidden], [aria-hidden=true]")) return false;
                            if (
                                el.tagName === "A" &&
                                el.parentElement?.matches("p") &&
                                el.parentElement.textContent.trim() !== el.textContent.trim()
                            )
                                return false;
                            const label = el.matches("[type=radio], [type=checkbox]")
                                ? el.labels?.[0] || el.closest("label")
                                : null;
                            const rect = (label || el).getBoundingClientRect();
                            return (
                                rect.width > 0 &&
                                rect.height > 0 &&
                                (rect.width < 43.99 || rect.height < 43.99)
                            );
                        })
                        .map((el) => ({
                            tag: el.tagName,
                            name: (
                                el.getAttribute("aria-label") ||
                                el.textContent ||
                                el.getAttribute("type") ||
                                ""
                            )
                                .trim()
                                .slice(0, 40),
                            width: Math.round(el.getBoundingClientRect().width),
                            height: Math.round(el.getBoundingClientRect().height),
                        }))
                        .slice(0, 20);
                });
                const axe = await new AxeBuilder({ page })
                    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"])
                    .analyze();
                measured.axe = axe.violations.map((rule) => ({
                    id: rule.id,
                    targets: rule.nodes.map((node) => node.target),
                }));
            }
            const file = path.resolve(
                raw,
                row.id + "-" + lang + "-" + theme + "-" + width + ".png",
            );
            const masking = {
                animations: "disabled",
                mask: [
                    page.locator("input[readonly][value^=http],.ops-ref,time"),
                    page.getByText(/^BC-[A-Z0-9]{26}$/),
                ],
                maskColor: "#607267",
            };
            await page.screenshot({ path: file, ...masking });
            if (fullPage) {
                await page.evaluate(async () => {
                    const height = document.documentElement.scrollHeight;
                    for (let y = 0; y < height; y += Math.max(480, innerHeight - 80)) {
                        scrollTo({ top: y, behavior: "instant" });
                        await new Promise((done) => requestAnimationFrame(done));
                    }
                    await Promise.all(
                        [...document.images]
                            .filter((img) => img.currentSrc)
                            .map((img) => img.decode().catch(() => {})),
                    );
                    scrollTo({ top: 0, behavior: "instant" });
                });
                await page.screenshot({
                    path: file.replace(/\.png$/, ".full.jpg"),
                    fullPage: true,
                    type: "jpeg",
                    quality: 72,
                    ...masking,
                });
            }
            filenames.get(row.id).push(file);
            const record = { id: row.id, lang, theme, width, ...measured, requestedLanguage: lang };
            results.push(record);
            if (process.env.BIRRCART_AUDIT_AXE === "1") {
                await appendFile(
                    path.join(raw, "measurements.jsonl"),
                    JSON.stringify(record) + "\n",
                );
            }
        }
    }
}
try {
    for (const lang of languages) {
        for (const row of screens.filter((row) => include(row.id))) {
            if (!filenames.has(row.id)) filenames.set(row.id, []);
            try {
                await capture(row, lang);
                console.log(lang, row.id);
            } catch (error) {
                console.error(
                    "Capture failed",
                    lang,
                    row.id,
                    String(error.message)
                        .split("\n")[0]
                        .replace(/BC-[A-Z0-9]+/g, "[order]"),
                );
                results.push({
                    id: row.id,
                    lang,
                    error: String(error.message)
                        .split("\n")[0]
                        .replace(/BC-[A-Z0-9]+/g, "[order]"),
                });
            }
        }
    }
    const previous = wanted.size
        ? await readFile(path.join(evidence, "matrix.json"), "utf8")
              .then(JSON.parse)
              .catch(() => [])
        : [];
    const merged = [...previous.filter((row) => !include(row.id)), ...results];
    await writeFile(path.join(evidence, "matrix.json"), JSON.stringify(merged, null, 1) + "\n");
    for (const [id, files] of filenames) {
        if (files.length !== 12) continue;
        for (const complete of fullPage ? [false, true] : [false]) {
            execFileSync("magick", [
                "montage",
                "-font",
                font,
                "-pointsize",
                "11",
                "-background",
                "#f3f1eb",
                "-fill",
                "#182c23",
                ...files.flatMap((file, index) => [
                    "-label",
                    languages[Math.floor(index / 6)].toUpperCase() +
                        "   " +
                        themes[Math.floor(index / 3) % 2] +
                        "   " +
                        widths[index % 3][0],
                    complete ? file.replace(/\.png$/, ".full.jpg") : file,
                ]),
                "-thumbnail",
                complete ? "380x740" : "420x280",
                "-geometry",
                complete ? "380x750+3+3" : "420x300+3+3",
                "-tile",
                "3x4",
                "-quality",
                "80",
                path.resolve(evidence, complete ? "full-gallery" : "gallery", id + ".webp"),
            ]);
        }
    }
    const failed = results.filter((r) => r.error);
    console.log(
        "Captured",
        results.length - failed.length,
        "images.",
        failed.length,
        "combinations skipped.",
        results.filter((r) => r.overflow > 1).length,
        "reflow findings.",
    );
    if (failed.length) process.exitCode = 1;
} finally {
    await browser.close();
}
