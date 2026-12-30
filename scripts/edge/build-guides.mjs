// Edge IT Vault fork: renders the user guides in docs/guides/*.html to US Letter PDFs in docs/guides/pdf/,
// and the internal admin runbook in docs/admin/*.html to docs/admin/pdf/.
// Links between guides are relative in the HTML; in the PDFs they point at the public copies on edgeitky.com.
// Run after editing a guide: node scripts/edge/build-guides.mjs  (needs Playwright's Chromium and internet for the fonts)
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

// Where Company Website publishes the guide PDFs.
const PUBLIC_PDF_BASE = "https://edgeitky.com/vault/pdf/";

const dirs = ["guides", "admin"].map((d) =>
  fileURLToPath(new URL(`../../docs/${d}/`, import.meta.url)),
);

const browser = await chromium.launch();
const page = await browser.newPage();
for (const dir of dirs)
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".html"))) {
    await page.goto(pathToFileURL(join(dir, file)).href, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    // Chromium would otherwise write a relative link into the PDF as a file:// path on the build machine.
    const badLinks = await page.evaluate((base) => {
      const bad = [];
      for (const a of document.querySelectorAll("a[href]")) {
        const href = a.getAttribute("href");
        const guide = href.match(/^(\d\d-[a-z-]+)\.html$/);
        if (guide) a.href = `${base}${guide[1]}.pdf`;
        else if (!/^(https:|mailto:|tel:|#)/.test(href)) bad.push(href);
      }
      return bad;
    }, PUBLIC_PDF_BASE);
    if (badLinks.length)
      throw new Error(`${file}: links that won't work in a PDF: ${badLinks.join(", ")}`);
    const out = join(dir, "pdf", file.replace(/\.html$/, ".pdf"));
    await page.pdf({ path: out, format: "Letter", printBackground: true, preferCSSPageSize: true });
    console.log(`wrote ${out}`);
  }
await browser.close();
