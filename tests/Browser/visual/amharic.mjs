import { chromium, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
const base = new URL(process.env.APP_URL || "");
if (
    !process.argv[2] ||
    base.hostname !== "127.0.0.1" ||
    process.env.APP_ENV !== "testing" ||
    process.env.DB_DATABASE !== "birrcart_ui_audit_journey"
)
    throw Error("Use the dedicated local UI test database and supply an output folder.");
const directory = process.argv[2];
await mkdir(directory, { recursive: true });
const fixture = JSON.parse(
    execFileSync("php", ["tests/Browser/visual/catalog-fixtures.php"], { encoding: "utf8" }),
);
const browser = await chromium.launch();
async function mobile() {
    const context = await browser.newContext({
        baseURL: base.href,
        viewport: { width: 390, height: 844 },
        reducedMotion: "reduce",
        timezoneId: "Africa/Addis_Ababa",
    });
    const page = await context.newPage();
    await page.goto("/");
    await page.getByRole("button", { name: "አማርኛ", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "am");
    return page;
}
async function signIn(page, user) {
    await page.goto("/login");
    await page.locator("input[name=email]").fill(user.email);
    await page.locator("input[name=password]").fill(user.password);
    await page.locator("[data-test=login-button]").click();
    if (user.recovery) {
        await page.getByRole("button", { name: "በመልሶ ማግኛ ኮድ ይግቡ" }).click();
        await page.locator("input[name=recovery_code]").fill(user.recovery);
        await page.getByRole("button", { name: "ይቀጥሉ", exact: true }).click();
    }
    await page.waitForURL("**/account");
}
async function screenshot(page, name, reference) {
    await page.evaluate(() => document.fonts.ready);
    const image = await page.screenshot({
        animations: "disabled",
        mask: [
            page.getByText(reference, { exact: true }),
            page.locator(".ops-ref, time, input[readonly]"),
        ],
        maskColor: "#607267",
    });
    execFileSync("magick", ["-", "-quality", "78", path.join(directory, name + ".webp")], {
        input: image,
    });
}
try {
    const buyer = await mobile();
    await buyer.goto("/products/studio-desk-pack");
    await buyer.getByRole("button", { name: "ወደ ጋሪ ጨምር" }).click();
    await expect(buyer.locator('[aria-live="polite"] a[href="/cart"]')).toBeVisible();
    await buyer.goto("/checkout");
    await buyer.getByLabel("ሙሉ ስም").fill("Sample shopper");
    await buyer.getByLabel("ኢሜይል", { exact: true }).fill("shopper@example.test");
    const zone = buyer.getByLabel("የማድረሻ አካባቢ");
    await zone.selectOption("outside");
    await expect(buyer.getByRole("alert")).toBeVisible();
    await zone.selectOption({ label: "ቦሌ · 85 ብር" });
    await buyer.getByLabel("የማድረሻ ስልክ").fill("0911000000");
    await buyer.getByLabel("የማድረሻ አድራሻና ምልክት").fill("Sample address in Bole");
    await buyer.getByRole("radio", {name: /የሙከራ ክፍያ/}).check();
    await expect(buyer.getByText("625 ብር", { exact: true })).toBeVisible();
    await buyer.getByRole("button", { name: "ትዕዛዝ ይላኩ" }).click();
    await buyer.waitForURL("**/orders/**");
    const reference = new URL(buyer.url()).pathname.split("/").pop();
    await expect(buyer.getByRole("link", { name: "Weekly Planner.pdf" })).toHaveCount(0);
    await buyer.getByRole("button", { name: "የተሳካ ክፍያ ይሞክሩ" }).click();
    await expect(buyer.getByRole("link", { name: "Weekly Planner.pdf" })).toBeVisible();
    await screenshot(buyer, "buyer-paid", reference);
    const owner = await mobile();
    await signIn(owner, fixture.accounts.owner);
    await owner.goto("/owner/orders/" + reference);
    await expect(owner.getByRole("heading", { name: "የትዕዛዝ ዝርዝር" })).toBeVisible();
    await expect(owner.getByText(/ተረጋግጧል/).first()).toBeVisible();
    await owner.getByLabel("የማድረስ ሠራተኛ").selectOption({ label: "Delivery Demo" });
    await owner.getByRole("button", { name: "ምደባ አስቀምጥ" }).click();
    await expect(owner.getByText("ለማድረስ ዝግጁ", { exact: true }).first()).toBeVisible();
    await screenshot(owner, "owner-assigned", reference);
    const courier = await mobile();
    await signIn(courier, fixture.accounts.delivery);
    await courier.goto("/delivery");
    const assignment = courier.locator(".ops-panel").filter({ hasText: reference });
    await assignment.getByRole("button", { name: "ማድረስ ጀምር" }).click();
    await assignment.getByRole("button", { name: "መድረሱን አረጋግጥ" }).click();
    await expect(assignment).toHaveCount(0);
    await buyer.reload();
    await expect(buyer.getByText("ደርሷል", { exact: true }).first()).toBeVisible();
    await screenshot(buyer, "buyer-delivered", reference);
    await writeFile(
        path.join(directory, "journey.json"),
        JSON.stringify(
            {
                language: "am",
                width: 390,
                feeETB: 85,
                totalETB: 625,
                realMerchant: false,
                ownerMfa: true,
                receipt: "delivered",
                entitlementVisible: true,
            },
            null,
            2,
        ) + "\n",
    );
    console.log("Amharic guest, owner MFA and courier journey passed, 625 ETB simulated payment.");
} finally {
    await browser.close();
}
