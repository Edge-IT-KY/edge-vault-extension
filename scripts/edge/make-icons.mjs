// Edge IT Vault fork: regenerates every extension icon PNG from the Edge IT emblem.
//   node scripts/edge/make-icons.mjs
// Needs Playwright (already a dev dependency) and an installed Edge or Chrome.
// Variants (same file names as upstream so no code changes are needed):
//   iconNN.png        navy tile, white emblem (unlocked)
//   iconNN_gray.png   gray tile (logged out)
//   iconNN_locked.png navy tile + padlock badge
//   berryNN.png       navy tile + notification dot
//   *_beta.png        same art as the regular icon
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../../", import.meta.url));
const emblem = readFileSync(join(root, "libs/assets/src/svg/svgs/shield.ts"), "utf8").match(/<g class="tw-fill-fg-nav">([\s\S]*?)<\/g>/)[1];

const NAVY = "#06004F";
const GRAY = "#8B8FA3";

function svg(kind, size) {
  const tile = kind === "gray" ? GRAY : NAVY;
  // Emblem is 382x178 (viewBox 112 -6 382 178); center it in a 460x460 tile.
  const art = `<rect width="460" height="460" rx="84" fill="${tile}"/><g transform="translate(39 120)" fill="#fff">${emblem}</g>`;
  let extra = "";
  if (kind === "locked") {
    extra = `<circle cx="352" cy="352" r="104" fill="#fff"/><g fill="${NAVY}"><rect x="304" y="338" width="96" height="70" rx="12"/><path d="M322 342v-22a30 30 0 0 1 60 0v22h-16v-22a14 14 0 0 0-28 0v22z"/></g>`;
  } else if (kind === "berry") {
    extra = `<circle cx="352" cy="352" r="96" fill="#E0166D" stroke="#fff" stroke-width="20"/>`;
  }
  // emblem path coordinates start at x=112,y=-6, so shift them to the origin
  const shifted = art.replace(`<g transform="translate(39 120)" fill="#fff">`, `<g transform="translate(${39 - 112} ${120 + 6})" fill="#fff">`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 460 460">${shifted}${extra}</svg>`;
}

const jobs = [];
const imgDir = join(root, "apps/browser/src/images");
for (const f of readdirSync(imgDir)) {
  let m;
  if ((m = f.match(/^icon(\d+)(?:_(gray|locked))?(?:_beta)?\.png$/))) jobs.push([join(imgDir, f), m[2] || "plain", +m[1]]);
  else if ((m = f.match(/^berry(\d+)\.png$/))) jobs.push([join(imgDir, f), "berry", +m[1]]);
  else if ((m = f.match(/^icon18_safari(_locked)?(@2x)?\.png$/))) jobs.push([join(imgDir, f), m[1] ? "locked" : "plain", m[2] ? 36 : 18]);
}
for (const [f, k, s] of [["chrome-icon128.png", "plain", 128], ["icon64.png", "plain", 64], ["windows-icon300.png", "plain", 300]]) {
  jobs.push([join(root, "apps/browser/store/icons", f), k, s]);
}

const browser = await chromium.launch({ channel: "msedge" }).catch(() => chromium.launch());
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const [file, kind, size] of jobs) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0;background:transparent">${svg(kind, size)}</body>`);
  writeFileSync(file, await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } }));
}
await browser.close();
console.log(`wrote ${jobs.length} icons`);
