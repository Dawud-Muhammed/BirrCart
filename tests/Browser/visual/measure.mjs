import { chromium } from "playwright";
import { createServer, request } from "node:http";
import { gzipSync } from "node:zlib";
import { once } from "node:events";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const destination = process.argv[2];
const warm = process.env.BIRRCART_METRICS_CACHE === "warm";
if (!destination) throw Error("Pass an evidence directory.");
const origin = new URL(process.env.BIRRCART_METRICS_ORIGIN || "http://127.0.0.1:8042");
if (origin.hostname !== "127.0.0.1") throw Error("Use the loopback demonstration origin.");
const proxy = createServer((incoming, outgoing) => {
    const path = new URL(incoming.url, "http://localhost").pathname;
    if (
        incoming.method !== "GET" ||
        !/^\/(?:$|products\/weekly-planner$|build\/|images\/|fonts\/|favicon\.ico$)/.test(path)
    ) {
        outgoing.writeHead(404).end();
        return;
    }
    const upstream = request(
        {
            hostname: origin.hostname,
            port: origin.port,
            path: incoming.url,
            headers: { host: incoming.headers.host, "accept-encoding": "identity" },
        },
        async (response) => {
            const parts = [];
            for await (const part of response) parts.push(part);
            let body = Buffer.concat(parts);
            const headers = { ...response.headers };
            delete headers["transfer-encoding"];
            delete headers["set-cookie"];
            if (warm && /^\/(?:build|images|fonts)\//.test(path)) {
                headers["cache-control"] = "public, max-age=3600";
            }
            if (
                /text|json|javascript|svg/.test(headers["content-type"] || "") &&
                body.length > 512
            ) {
                body = gzipSync(body, { level: 6 });
                headers["content-encoding"] = "gzip";
            }
            headers["content-length"] = body.length;
            outgoing.writeHead(response.statusCode, headers).end(body);
        },
    );
    upstream.on("error", () => outgoing.writeHead(502).end());
    upstream.end();
});
proxy.listen(0, "127.0.0.1");
await once(proxy, "listening");
const base = "http://127.0.0.1:" + proxy.address().port;
const browser = await chromium.launch();
const metrics = {};
try {
    for (const [name, path] of [
        ["home", "/"],
        ["digital", "/products/weekly-planner"],
    ]) {
        metrics[name] = [];
        for (let i = 0; i < 3; i++) {
            const context = await browser.newContext({
                viewport: { width: 390, height: 844 },
                reducedMotion: "reduce",
            });
            const page = await context.newPage();
            const network = await context.newCDPSession(page);
            await network.send("Network.enable");
            await network.send("Network.setCacheDisabled", { cacheDisabled: !warm });
            await network.send("Network.emulateNetworkConditions", {
                offline: false,
                latency: 120,
                downloadThroughput: 200000,
                uploadThroughput: 100000,
            });
            await network.send("Emulation.setCPUThrottlingRate", { rate: 4 });
            await page.addInitScript(() => {
                window.sample = { lcp: 0, cls: 0, interaction: 0 };
                new PerformanceObserver((list) => {
                    for (const e of list.getEntries()) window.sample.lcp = e.startTime;
                }).observe({ type: "largest-contentful-paint", buffered: true });
                new PerformanceObserver((list) => {
                    for (const e of list.getEntries())
                        if (!e.hadRecentInput) window.sample.cls += e.value;
                }).observe({ type: "layout-shift", buffered: true });
                new PerformanceObserver((list) => {
                    for (const e of list.getEntries())
                        if (e.interactionId)
                            window.sample.interaction = Math.max(
                                e.duration,
                                window.sample.interaction,
                            );
                }).observe({ type: "event", buffered: true, durationThreshold: 16 });
            });
            if (warm) {
                await page.goto(base + path);
                await page.waitForLoadState("networkidle");
                await page.evaluate(() => document.fonts.ready);
                await page.goto("about:blank");
            }
            const response = await page.goto(base + path);
            if (response.status() !== 200 || !/<h1[\s>]/.test(await response.text()))
                throw Error("Missing server-rendered page");
            await page.waitForLoadState("networkidle");
            await page.evaluate(() => document.fonts.ready);
            await page.getByRole("button", { name: "Open menu" }).click();
            await page.keyboard.press("Escape");
            await page.waitForTimeout(200);
            metrics[name].push(
                await page.evaluate(() => {
                    const entries = [
                        ...performance.getEntriesByType("navigation"),
                        ...performance.getEntriesByType("resource"),
                    ];
                    return {
                        ...window.sample,
                        bytes: entries.reduce((t, e) => t + e.transferSize, 0),
                        requests: entries.length,
                        javascriptBytes: entries
                            .filter((e) => e.name.split("?")[0].endsWith(".js"))
                            .reduce((t, e) => t + e.transferSize, 0),
                    };
                }),
            );
            await context.close();
        }
    }
    await mkdir(destination, { recursive: true });
    await writeFile(
        join(destination, warm ? "mobile-warm-metrics.json" : "mobile-metrics.json"),
        JSON.stringify(metrics, null, 2) + "\n",
    );
    for (const [page, rows] of Object.entries(metrics)) {
        const median = (key) => rows.map((x) => x[key]).sort((a, b) => a - b)[1];
        console.log(
            page,
            "median LCP ms",
            median("lcp"),
            "CLS",
            Math.max(...rows.map((x) => x.cls)),
            "gzip bytes",
            median("bytes"),
            "JS bytes",
            median("javascriptBytes"),
            "interaction ms",
            median("interaction"),
        );
    }
} finally {
    await browser.close();
    proxy.close();
}
