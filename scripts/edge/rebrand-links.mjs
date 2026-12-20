// Edge IT Vault fork: points upstream help/legal/marketing links at edgeitky.com.
//   node scripts/edge/rebrand-links.mjs
// Skips tests, stories, docs and node_modules. Re-run after merging a new upstream release.
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";

const HELP = "https://edgeitky.com/contact";
const mapUrl = (url) => {
  const path = url.replace(/^https?:\/\/(?:[a-z0-9-]+\.)?bitwarden(?:-gov)?\.(?:com|net|eu)/i, "");
  if (/^\/terms/i.test(path)) return "https://edgeitky.com/terms";
  if (/^\/privacy/i.test(path)) return "https://edgeitky.com/pp";
  return HELP;
};
// Runtime server hosts and the phishing list are not marketing links; leave them alone.
const KEEP =
  /\/\/(?:assets|api|identity|icons|notifications|events|scim|send|vault|fillassist)\.bitwarden/i;
const URL_RE =
  /https?:\/\/(?:[a-z0-9-]+\.)?bitwarden(?:-gov)?\.(?:com|net|eu)(?:\/[^\s"'`)<>]*)?/gi;

const skipDir = new Set([
  "node_modules",
  ".git",
  "_locales",
  "locales",
  "spec-data",
  "lit-stories",
  "dist",
  "build",
  "coverage",
  ".angular",
]);
const wantFile = (n) => /\.(ts|html|tsx|json|mjs)$/.test(n) && !/\.(spec|stories)\.ts$/.test(n);
let changed = 0;
function walk(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (!skipDir.has(n)) walk(p);
      continue;
    }
    if (!wantFile(n) || n === "package-lock.json") continue;
    const s = readFileSync(p, "utf8");
    const out = s.replace(URL_RE, (m) => (KEEP.test(m) ? m : mapUrl(m)));
    if (out !== s) {
      writeFileSync(p, out);
      changed++;
      console.log("links:", p.split("\\").join("/"));
    }
  }
}
for (const d of ["libs", "apps/browser/src", "apps/browser/config", "apps/browser/webpack"]) {
  try {
    walk(d);
  } catch {
    /* folder may not exist */
  }
}
console.log("files changed:", changed);
