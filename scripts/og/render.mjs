// Renders scripts/og/card.html to app/opengraph-image.jpg (1200×630).
// Needs Playwright: PLAYWRIGHT=/path/to/node_modules/playwright node scripts/og/render.mjs
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
// Playwright isn't a dependency of the site, so it can come from anywhere on disk.
const load = createRequire(import.meta.url);
const { chromium } = load(process.env.PLAYWRIGHT || "playwright");

{
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
    await page.goto("file://" + path.join(here, "card.html"), { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const png = await page.screenshot({ type: "png" });
    await browser.close();
    await sharp(png).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(here, "../../app/opengraph-image.jpg"));
    console.log("app/opengraph-image.jpg written");
}
