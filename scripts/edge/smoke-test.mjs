// Loads the built extension in Edge/Chrome, opens the popup and checks branding + default server.
//   node scripts/edge/smoke-test.mjs [build-dir] [screenshot.png]
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = fileURLToPath(new URL("../../", import.meta.url));
const dir = resolve(process.argv[2] || join(root, "apps/browser/build"));
const shot = process.argv[3] || join(root, "smoke-popup.png");
const userData = mkdtempSync(join(tmpdir(), "edge-vault-smoke-"));

const ctx = await chromium.launchPersistentContext(userData, {
  channel: "msedge",
  headless: false,
  args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`],
  viewport: { width: 420, height: 640 },
});
let [sw] = ctx.serviceWorkers();
if (!sw) sw = await ctx.waitForEvent("serviceworker", { timeout: 30000 });
const id = new URL(sw.url()).host;
const page = await ctx.newPage();
await page.goto(`chrome-extension://${id}/popup/index.html`);
await page.waitForTimeout(6000);
await page
  .getByRole("button", { name: /^log in$/i })
  .first()
  .click()
  .catch(() => {});
await page.waitForTimeout(3000);
const text = (await page.locator("body").innerText()).replace(/\s+/g, " ").trim();
await page.screenshot({ path: shot });
console.log("extension id:", id);
console.log("title:", await page.title());
console.log("popup text:", text.slice(0, 300));
console.log("mentions Bitwarden:", /bitwarden/i.test(text));
console.log("mentions vault.edgeitky.com:", text.includes("vault.edgeitky.com"));
await ctx.close();
