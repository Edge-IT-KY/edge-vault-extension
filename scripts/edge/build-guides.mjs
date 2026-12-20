// Edge IT Vault fork: renders the user guides in docs/guides/*.html to US Letter PDFs in docs/guides/pdf/,
// and the internal admin runbook in docs/admin/*.html to docs/admin/pdf/.
// Run after editing a guide: node scripts/edge/build-guides.mjs  (needs Playwright's Chromium and internet for the fonts)
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const dirs = ["guides", "admin"].map((d) =>
  fileURLToPath(new URL(`../../docs/${d}/`, import.meta.url)),
);

const browser = await chromium.launch();
const page = await browser.newPage();
for (const dir of dirs)
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".html"))) {
    await page.goto(pathToFileURL(join(dir, file)).href, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const out = join(dir, "pdf", file.replace(/\.html$/, ".pdf"));
    await page.pdf({ path: out, format: "Letter", printBackground: true, preferCSSPageSize: true });
    console.log(`wrote ${out}`);
  }
await browser.close();
