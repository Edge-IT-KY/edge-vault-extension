// Edge IT Vault fork: regenerates every extension icon PNG as the Edge IT Vault padlock
// (navy tile, light-blue shackle, blue padlock body with the white Edge IT "E"; picked by Jeff 2026-12-05).
//   node scripts/edge/make-icons.mjs
// Needs Playwright (already a dev dependency) and an installed Edge or Chrome.
// Variants (same file names as upstream so no code changes are needed):
//   iconNN.png        navy tile, padlock (unlocked)
//   iconNN_gray.png   gray padlock (logged out)
//   iconNN_locked.png navy tile + padlock badge
//   berryNN.png       navy tile + notification dot
//   *_beta.png        same art as the regular icon
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../../", import.meta.url));
const full = readFileSync(join(root, "libs/assets/src/svg/svgs/shield.ts"), "utf8").match(/<g class="tw-fill-fg-nav">([\s\S]*?)<\/g>/)[1];
// Toolbar icons are tiny, so draw only the bold "E" letterform (drop the thin swoosh, which turns into noise at 16px).
const emblem = full.split(/(?=<(?:path|polygon))/).filter((_, i) => i !== 1).join("");

const NAVY = "#06004F";
const BLUE = "#436BE2";
const GRAY = "#8B8FA3";
const LIGHT = "#A9BCF5";

// Padlock art in the 460 x 460 tile; the E sits on the padlock body.
function padlock(tile, shackle, body) {
  return (
    `<rect width="460" height="460" rx="84" fill="${tile}"/>` +
    `<path d="M138 205V147.6a92 92 0 0 1 184 0V205" fill="none" stroke="${shackle}" stroke-width="38" stroke-linecap="round"/>` +
    `<rect x="76.7" y="195.5" width="306.7" height="226.2" rx="42.2" fill="${body}"/>` +
    `<g transform="translate(-31.89 236.71) scale(0.8984)" fill="#fff">${emblem}</g>`
  );
}

function svg(kind, size) {
  const shifted = kind === "gray" ? padlock("#5F6378", "#D0D3DE", GRAY) : padlock(NAVY, LIGHT, BLUE);
  let extra = "";
  if (kind === "locked") {
    extra = `<circle cx="352" cy="352" r="104" fill="#fff"/><g fill="${NAVY}"><rect x="304" y="338" width="96" height="70" rx="12"/><path d="M322 342v-22a30 30 0 0 1 60 0v22h-16v-22a14 14 0 0 0-28 0v22z"/></g>`;
  } else if (kind === "berry") {
    extra = `<circle cx="352" cy="352" r="96" fill="#E0166D" stroke="#fff" stroke-width="20"/>`;
  }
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
