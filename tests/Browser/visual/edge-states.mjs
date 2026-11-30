import assert from "node:assert/strict";
import { readFile, mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium, expect } from "@playwright/test";

// Run against a local client build using intercepted Inertia documents and responses.
// No request may reach the network. No sessions, database or payment credentials required.
const origin = "http://birrcart-fixture.test";
const output = process.argv[2] ?? "docs/ui-redesign/screens/edge-states";
const manifest = JSON.parse(await readFile("public/build/manifest.json", "utf8"));
const appFile = manifest["resources/js/app.tsx"].file;
const cssFile = manifest["resources/css/app.css"].file;
const assets = new Map();
for (const name of await readdir("public/build/assets"))
    assets.set("/build/assets/" + name, await readFile("public/build/assets/" + name));
const product = {
    id: 1,
    name: "Studio notebook",
    name_am: "የስቱዲዮ ማስታወሻ ደብተር",
    slug: "studio-notebook",
    kind: "physical",
    price_minor: 15000,
    selling_minor: 15000,
    description: "",
    category: "Stationery",
    stock: 0,
    image: null,
};
const item = {
    product_id: 1,
    name: product.name,
    name_am: product.name_am,
    slug: product.slug,
    kind: "physical",
    image: product.image,
    quantity: 99,
    unit_minor: 15000,
    total_minor: 1485000,
};
const cart = {
    items: [{ ...item, kind: "digital", quantity: 1, total_minor: 15000 }],
    subtotal_minor: 15000,
    total_minor: 15000,
    discount_minor: 0,
    delivery_minor: 0,
    requires_delivery: false,
    requires_service: false,
    issues: [],
};
const translation = {
    en: {
        stock: "Out of stock",
        disabled: "No payment method is currently available.",
        retained: "The name has already been taken.",
        draft: "Sample delivery area",
    },
    am: {
        stock: "በክምችት የለም",
        disabled: "ለጊዜው የክፍያ ዘዴ የለም።",
        retained: "ስም አስቀድሞ ተመዝግቧል።",
        draft: "የሙከራ ማድረሻ",
    },
};
const methods = [
    {
        id: "manual",
        label: "Bank transfer · owner review required",
        label_am: "የባንክ ዝውውር · ማረጋገጫ ያስፈልጋል",
        mode: "demo",
        instructions: "",
    },
    {
        id: "sandbox",
        label: "Demo payment · no money moves",
        label_am: "የሙከራ ክፍያ · ገንዘብ አይተላለፍም",
        mode: "demo",
        instructions: "",
    },
];
const owner = { id: 1, name: "Sample owner", role: "owner", email: "owner@example.test" };
const emptyRecords = {
    data: [],
    current_page: 1,
    last_page: 1,
    next_page_url: null,
    prev_page_url: null,
    total: 0,
};
const screenDefinitions = {
    "sold-out": [
        "store/Product",
        "/products/studio-notebook",
        () => ({ product, parts: [], files: [] }),
    ],
    "cart-cap": [
        "store/Cart",
        "/cart",
        () => ({
            cart: {
                ...cart,
                items: [item],
                requires_delivery: true,
                subtotal_minor: item.total_minor,
                total_minor: item.total_minor,
            },
        }),
    ],
    "expired-offer": [
        "store/Product",
        "/products/studio-notebook",
        () => ({ product: { ...product, stock: 4 }, parts: [], files: [] }),
    ],
    "spin-off": [
        "store/Home",
        "/",
        () => ({ sections: [], deals: [], products: [{ ...product, stock: 4 }], availableKinds: [product.kind], featuredSectionIndex: null, featuredComponents: [] }),
    ],
    "spin-guest": [
        "manage/spin",
        "/spin-and-win",
        () => ({
            verifiedOnly: true,
            minimumAge: 1,
            dailyLimit: 1,
            lifetimeLimit: 3,
            prizes: [],
            results: null,
        }),
    ],
    "payment-unconfigured": [
        "store/Checkout",
        "/checkout",
        () => ({ cart, zones: [], checkout_token: "fixture", methods: [] }),
    ],
    "payment-options": [
        "store/Checkout",
        "/checkout",
        () => ({ cart, zones: [], checkout_token: "fixture", methods }),
    ],
    "editor-invalid": [
        "manage/owner",
        "/owner/manage/zones",
        () => ({
            section: "zones",
            sections: { zones: "Delivery zones" },
            records: emptyRecords,
            options: [],
        }),
    ],
};
const results = [];
const type = {
    js: "text/javascript",
    css: "text/css",
    webp: "image/webp",
    woff2: "font/woff2",
    svg: "image/svg+xml",
    png: "image/png",
    ico: "image/x-icon",
};
const browser = await chromium.launch();
await mkdir(output, { recursive: true });
try {
    for (const [id, [component, pathname, specific]] of Object.entries(screenDefinitions)) {
        const panels = [];
        for (const locale of ["en", "am"])
            for (const theme of ["light", "dark"]) {
                const ctx = await browser.newContext({
                    colorScheme: theme,
                    reducedMotion: "reduce",
                    deviceScaleFactor: 1,
                    serviceWorkers: "block",
                });
                await ctx.addInitScript(
                    (theme) => localStorage.setItem("appearance", theme),
                    theme,
                );
                const page = await ctx.newPage();
                const pageErrors = [];
                page.on("pageerror", (e) => pageErrors.push(e.message));
                let invalid = false,
                    submitted = 0;
                const doc = () => ({
                    component,
                    url: pathname,
                    version: "isolated-ui-fixture",
                    props: {
                        errors: invalid ? { name: translation[locale].retained } : {},
                        auth: { user: id === "editor-invalid" ? owner : null },
                        locale,
                        cartCount: id === "cart-cap" ? 99 : 0,
                        spinEnabled: id === "spin-guest",
                        canonical: origin + pathname,
                        ...specific(),
                    },
                    encryptHistory: false,
                    clearHistory: false,
                    flash: {},
                });
                await page.route("**/*", async (route) => {
                    const req = route.request(),
                        url = new URL(req.url());
                    assert.equal(url.origin, origin);
                    if (url.pathname === "/checkout/quote") return route.fulfill({ json: cart });
                    if (req.method() === "POST") {
                        assert.equal(id, "editor-invalid");
                        assert.equal(url.pathname, "/owner/manage/zones");
                        const contentType = req.headers()["content-type"] || "";
                        const body = contentType.startsWith("multipart/form-data")
                            ? Object.fromEntries(await new Response(req.postDataBuffer(), {
                                  headers: { "Content-Type": contentType },
                              }).formData())
                            : req.postDataJSON();
                        assert.ok(body.name_am);
                        assert.equal(String(body.fee_minor), "1250");
                        invalid = true;
                        submitted++;
                        return route.fulfill({
                            status: 200,
                            headers: { "X-Inertia": "true" },
                            json: doc(),
                        });
                    }
                    if (url.pathname === pathname) {
                        const json = JSON.stringify(doc()).replaceAll("<", "\\u003c");
                        return route.fulfill({
                            contentType: "text/html",
                            body: `<!doctype html><html lang="${locale}" class="${theme === "dark" ? "dark" : ""}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/build/${cssFile}"><script type="module" src="/build/${appFile}"></script></head><body class="font-sans antialiased"><script data-page="app" type="application/json">${json}</script><div id="app"></div></body></html>`,
                        });
                    }
                    let data = assets.get(url.pathname);
                    if (
                        !data &&
                        /^\/(?:fonts|images|favicon)\b/.test(url.pathname) &&
                        !url.pathname.includes("..")
                    ) {
                        try {
                            data = await readFile(path.join("public", url.pathname));
                        } catch {
                            /* Nonessential fallback */
                        }
                    }
                    if (!data) return route.fulfill({ status: 404 });
                    return route.fulfill({
                        body: data,
                        contentType:
                            type[path.extname(url.pathname).slice(1)] || "application/octet-stream",
                    });
                });
                const copy = translation[locale];
                for (const width of [390, 768, 1440]) {
                    const height = width === 390 ? 844 : width === 768 ? 1024 : 900;
                    await page.setViewportSize({ width, height });
                    invalid = false;
                    submitted = 0;
                    await page.goto(origin + pathname);
                    await page.locator("main").waitFor({ timeout: 10000 });
                    const main = page.locator("main");
                    let target = main;
                    if (id === "sold-out") {
                        const button = main.getByRole("button", { name: copy.stock });
                        await expect(button).toBeDisabled();
                        target = button;
                    } else if (id === "cart-cap") {
                        const controls = main.locator(".bc-stepper");
                        await expect(controls.locator("output")).toHaveText("99");
                        await expect(controls.locator("button").first()).toBeEnabled();
                        await expect(controls.locator("button").last()).toBeDisabled();
                        target = controls;
                    } else if (id === "expired-offer") {
                        await expect(main.locator("del,[role=timer],time[datetime]")).toHaveCount(
                            0,
                        );
                        await expect(main.locator(".bc-price")).toHaveCount(1);
                        await expect(main.locator(".bc-price")).toContainText(/150/);
                        target = main.locator(".bc-price");
                    } else if (id === "spin-off") {
                        await expect(page.locator('a[href="/spin-and-win"]')).toHaveCount(0);
                        await expect(main.locator('[role="timer"],del')).toHaveCount(0);
                        target = page.locator("footer");
                    } else if (id === "spin-guest") {
                        await expect(main.locator('a[href="/login"]')).toBeVisible();
                        await expect(main.locator('form[action="/spin-and-win"]')).toHaveCount(0);
                        target = main.locator('a[href="/login"]');
                    } else if (id.startsWith("payment-")) {
                        if (id === "payment-unconfigured") {
                            target = main.getByText(copy.disabled, { exact: false });
                            await expect(main.locator("input[type=radio]")).toHaveCount(0);
                            await expect(
                                main.getByText(copy.disabled, { exact: false }),
                            ).toBeVisible();
                            await expect(main.locator('form, input[type="email"]')).toHaveCount(0);
                            await expect(main.locator('a[href="/cart"]').last()).toBeVisible();
                        } else {
                            target = main.locator("#payment-method-heading");
                            await expect(main.locator("input[type=radio]")).toHaveCount(2);
                            for (const m of methods)
                                await expect(
                                    main.getByRole("radio", {
                                        name: locale === "am" ? m.label_am : m.label,
                                    }),
                                ).toBeVisible();
                            await expect(main.locator("input[value=chapa]")).toHaveCount(0);
                        }
                    } else {
                        await main
                            .getByRole("button", {
                                name: locale === "en" ? "Add record" : "መዝገብ ያክሉ",
                            })
                            .click();
                        const form = main
                            .locator("form")
                            .filter({ has: page.locator("input[name=name_am]") });
                        await form.locator("input[name=name]").fill(copy.draft);
                        await form.locator("input[name=name_am]").fill("የሙከራ ማድረሻ");
                        const fee = form.locator('input[inputmode="decimal"]');
                        await fee.fill("12.50");
                        await form.locator("button").last().click();
                        await expect(form.getByRole("alert")).toContainText(copy.retained);
                        await expect(form.locator("input[name=name]")).toHaveValue(copy.draft);
                        await expect(fee).toHaveValue("12.50");
                        await expect(form.locator("input[name=fee_minor]")).toHaveValue("1250");
                        await expect(form.locator("button").last()).toBeEnabled();
                        assert.equal(submitted, 1);
                        target = form.getByRole("alert");
                    }
                    await page.evaluate(() => document.fonts.ready);
                    await target.evaluate((el) => el.scrollIntoView({ block: "center" }));
                    const facts = await page.evaluate(() => ({
                        locale: document.documentElement.lang,
                        dark: document.documentElement.classList.contains("dark"),
                        overflow: document.documentElement.scrollWidth > innerWidth,
                    }));
                    assert.deepEqual(facts, { locale, dark: theme === "dark", overflow: false });
                    assert.deepEqual(pageErrors, []);
                    const png = await page.screenshot({ animations: "disabled" });
                    panels.push({ locale, theme, width, height, image: png.toString("base64") });
                    results.push({
                        id,
                        locale,
                        theme,
                        width,
                        height,
                        assertions: "passed",
                        overflow: facts.overflow,
                    });
                }
                await ctx.close();
            }
        // One contact sheet per state with the complete viewport retained for each cell.
        const sheet = await browser.newPage();
        const webp = await sheet.evaluate(async (panels) => {
            const canvas = document.createElement("canvas");
            canvas.width = 1140;
            canvas.height = 4 * 489;
            const ctx = canvas.getContext("2d");
            ctx.fillStyle = "#eceee7";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.font = "14px sans-serif";
            ctx.fillStyle = "#142521";
            for (const [i, p] of panels.entries()) {
                const img = new Image();
                img.src = "data:image/png;base64," + p.image;
                await img.decode();
                const scale = Math.min(370 / img.width, 450 / img.height, 1),
                    w = img.width * scale,
                    h = img.height * scale;
                const col = i % 3,
                    y = Math.floor(i / 3) * 489;
                ctx.fillText(
                    p.locale.toUpperCase() + "  /  " + p.theme + "  /  " + p.width + " px",
                    380 * col + 10,
                    y + 18,
                );
                ctx.drawImage(img, 380 * col + (380 - w) / 2, y + 27, w, h);
            }
            return canvas.toDataURL("image/webp", 0.8).split(",")[1];
        }, panels);
        await sheet.close();
        await writeFile(path.join(output, id + ".webp"), Buffer.from(webp, "base64"));
        console.log(id, "12 viewport, language and theme combinations passed");
    }
    await writeFile(
        path.join(output, "matrix.json"),
        JSON.stringify(
            {
                build: appFile,
                source: "Local compiled React screens with synthetic Inertia and validation responses. All browser requests intercepted.",
                results,
            },
            null,
            2,
        ) + "\n",
    );
} finally {
    await browser.close();
}
