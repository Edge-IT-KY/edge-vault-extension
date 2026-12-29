// Builds the Manifest V3 production extension for Chrome and Edge and zips each one.
//   node scripts/edge/package.mjs            (both)
//   node scripts/edge/package.mjs chrome     (one)
// Output: dist/edge-it-vault-<version>-<browser>.zip   (manifest.json is at the zip root)
// With EDGE_TEST_BUILD=1 (testers only, docs/TESTING-DEMO-ACCOUNT.md): dist/test/...-<browser>-test.zip,
// so a test build can never be picked up as a store zip.
import { execSync } from "node:child_process";
import {
  readFileSync,
  readdirSync,
  statSync,
  mkdirSync,
  writeFileSync,
  rmSync,
  existsSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import JSZip from "jszip";

const root = fileURLToPath(new URL("../../", import.meta.url));
const browserDir = join(root, "apps/browser");
const version = JSON.parse(readFileSync(join(browserDir, "package.json"), "utf8")).version;
const targets = process.argv.slice(2).length ? process.argv.slice(2) : ["chrome", "edge"];
const testBuild = process.env.EDGE_TEST_BUILD === "1";
const dist = join(root, "dist", testBuild ? "test" : "");
mkdirSync(dist, { recursive: true });

function walk(dir, base = dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory()
      ? walk(p, base)
      : [
          p
            .slice(base.length + 1)
            .split("\\")
            .join("/"),
        ];
  });
}

for (const target of targets) {
  console.log(`\n== Building ${target} (MV3, production) ==`);
  const build = join(browserDir, "build");
  if (existsSync(build)) rmSync(build, { recursive: true, force: true });
  execSync(`npm run build:prod:${target}`, { cwd: browserDir, stdio: "inherit" });

  const manifest = JSON.parse(readFileSync(join(build, "manifest.json"), "utf8"));
  if (manifest.manifest_version !== 3) throw new Error("expected a Manifest V3 build");
  if (manifest.version !== version)
    throw new Error(`manifest version ${manifest.version} != ${version}`);

  const zip = new JSZip();
  const fixedDate = new Date("2026-01-01T00:00:00Z"); // reproducible zips
  for (const f of walk(build).sort())
    zip.file(f, readFileSync(join(build, f)), { date: fixedDate });
  const suffix = testBuild ? "-test" : "";
  const out = join(dist, `edge-it-vault-${version}-${target}${suffix}.zip`);
  writeFileSync(
    out,
    await zip.generateAsync({
      type: "nodebuffer",
      compression: "DEFLATE",
      compressionOptions: { level: 9 },
    }),
  );
  console.log(`wrote ${out}`);
}
