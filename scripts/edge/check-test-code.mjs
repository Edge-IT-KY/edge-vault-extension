// Proves the demo sign-in code is in test zips only.
//   node scripts/edge/check-test-code.mjs absent <zip...>    (store / release zips)
//   node scripts/edge/check-test-code.mjs present <zip...>   (test zips; keeps the markers honest)
import { readFileSync } from "node:fs";
import JSZip from "jszip";

const MARKERS = ["Use demo account", "edge-demo-account", "demo-account.json"];
const [mode, ...zips] = process.argv.slice(2);
if (!["absent", "present"].includes(mode) || !zips.length) {
  console.error("usage: check-test-code.mjs absent|present <zip...>");
  process.exit(2);
}

let failed = false;
for (const path of zips) {
  const zip = await JSZip.loadAsync(readFileSync(path));
  const files = Object.values(zip.files).filter((f) => !f.dir);
  const found = new Map();
  for (const file of files) {
    const text = await file.async("string");
    for (const marker of MARKERS) {
      if (text.includes(marker) && !found.has(marker)) found.set(marker, file.name);
    }
  }
  // A tester's credentials file must never be packaged, in either kind of zip.
  const credentials = files.find((f) => f.name.split("/").pop() === "demo-account.json");
  const problems = [];
  if (credentials) problems.push(`contains ${credentials.name}`);
  for (const marker of MARKERS) {
    if (mode === "absent" && found.has(marker))
      problems.push(`has "${marker}" in ${found.get(marker)}`);
    if (mode === "present" && !found.has(marker)) problems.push(`is missing "${marker}"`);
  }
  if (problems.length) failed = true;
  console.log(`${path}: ${problems.length ? problems.join("; ") : `OK (${mode})`}`);
}
process.exit(failed ? 1 : 0);
