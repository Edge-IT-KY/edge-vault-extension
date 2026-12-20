// Edge IT Vault fork: replaces the upstream product name in every UI string of the extension's locale files.
// Only the "message" and "description" values change; message keys (e.g. "saveToBitwarden") are left alone so
// the extension code and upstream merges keep working.  Safe to re-run after merging a new upstream release.
//   node scripts/edge/rebrand-locales.mjs
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../apps/browser/src/_locales/", import.meta.url));
const BRAND = "Edge IT Vault";

// Ordered: longer phrases first.
const rules = [
  [/https?:\/\/bitwarden\.company\.com/gi, "https://vault.company.com"],
  [/user@bitwarden\.com/gi, "user@edgeitky.com"],
  [/\bBitwarden Password Manager\b/gi, BRAND],
  [/\bBitwarden (?:web )?vault\b/gi, BRAND],
  [/\bBitwarden Send\b/g, "Send"],
  [/\bBitwarden (web app)\b/gi, `${BRAND} $1`],
  [/\b(?:www\.)?bitwarden\.(?:com|eu|net)\b/gi, "edgeitky.com"],
  [/Bitwarden/g, BRAND],
  [/\bbitwarden\b/g, BRAND],
  [/BITWARDEN/g, BRAND.toUpperCase()],
];

let files = 0,
  changed = 0;
for (const dir of readdirSync(root)) {
  const f = join(root, dir, "messages.json");
  if (!existsSync(f)) continue;
  files++;
  const src = readFileSync(f, "utf8");
  const nl = src.includes("\r\n") ? "\r\n" : "\n";
  const out = src
    .split(/\r?\n/)
    .map((line) => {
      if (!/^\s*"(message|description)"\s*:/.test(line)) return line;
      // keep $PLACEHOLDER$ tokens intact
      const parts = line.split(/(\$[A-Za-z0-9_]+\$)/);
      return parts
        .map((p) =>
          /^\$[A-Za-z0-9_]+\$$/.test(p) ? p : rules.reduce((s, [re, to]) => s.replace(re, to), p),
        )
        .join("");
    })
    .join(nl);
  JSON.parse(out.replace(/^﻿/, "")); // must still be valid JSON
  if (out !== src) {
    writeFileSync(f, out);
    changed++;
  }
}
console.log(`locale files: ${files}, changed: ${changed}`);
