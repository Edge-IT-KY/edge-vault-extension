// Sets the extension version to Year.Month.Revision (e.g. 2026.12.1), date in America/New_York, in every file that holds it.
// Usage: node tools/set-version.mjs          -> next revision this month, or YYYY.M.1 in a new month
//        node tools/set-version.mjs X.Y.Z    -> set exactly
import { readFileSync, writeFileSync } from "node:fs";
const FILES = [
  "package.json",
  "apps/browser/package.json",
  "apps/browser/src/manifest.json",
  "apps/browser/src/manifest.v3.json",
];
const RE = /("version":\s*")([0-9.]+)(")/;
const cur = (readFileSync(FILES[0], "utf8").match(RE) || [])[2];
if (!cur) {
  console.error(`version not found in ${FILES[0]}`);
  process.exit(1);
}
let v = process.argv[2];
if (!v) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      year: "numeric",
      month: "numeric",
    })
      .formatToParts(process.env.VERSION_NOW ? new Date(process.env.VERSION_NOW) : new Date())
      .map((x) => [x.type, x.value]),
  );
  const [y, m] = [Number(p.year), Number(p.month)];
  const [cy, cm, cr] = cur.split(".").map(Number);
  v = cy === y && cm === m ? `${y}.${m}.${cr + 1}` : `${y}.${m}.1`;
}
if (!/^\d+\.\d+\.\d+$/.test(v)) {
  console.error("usage: node tools/set-version.mjs [X.Y.Z]");
  process.exit(1);
}
for (const f of FILES) writeFileSync(f, readFileSync(f, "utf8").replace(RE, `$1${v}$3`));
// package-lock.json: only the root package and the apps/browser workspace entries (not dependencies).
const LOCK = "package-lock.json";
writeFileSync(
  LOCK,
  readFileSync(LOCK, "utf8").replace(
    /("name": "(?:edge-vault-extension|@bitwarden\/browser)",\s*"version": ")[0-9.]+(")/g,
    `$1${v}$2`,
  ),
);
console.log(`set version ${v} (was ${cur}). Now add a ## ${v} entry at the top of CHANGELOG.md.`);
