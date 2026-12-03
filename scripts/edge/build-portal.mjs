// Edge IT Vault fork: assembles the client portal pages into dist/portal/, ready to upload to any static host.
//   node scripts/edge/build-portal.mjs
// Copies docs/portal/* and the printable guides from docs/guides/pdf/ (into pdf/), then checks every local link.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const src = join(root, "docs/portal");
const pdfs = join(root, "docs/guides/pdf");
const out = join(root, "dist/portal");

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(src, out, { recursive: true });
cpSync(pdfs, join(out, "pdf"), { recursive: true });

let broken = 0;
for (const file of readdirSync(out).filter((f) => f.endsWith(".html"))) {
  const html = readFileSync(join(out, file), "utf8");
  for (const [, ref] of html.matchAll(/(?:href|src)="([^"#:]+)(?:#[^"]*)?"/g)) {
    if (!existsSync(join(dirname(join(out, file)), ref))) {
      console.error(`${file}: broken link ${ref}`);
      broken++;
    }
  }
}
if (broken) {
  process.exit(1);
}
console.log(`wrote ${out}`);
