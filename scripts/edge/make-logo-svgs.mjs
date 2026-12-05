// Edge IT Vault fork: writes the in-extension logo SVGs (libs/assets/src/svg/svgs/*.ts) as the
// Edge IT Vault padlock (navy tile, light-blue shackle, blue body with the white Edge IT "E").
//   node scripts/edge/make-logo-svgs.mjs
// Same art as scripts/edge/make-icons.mjs (toolbar PNGs) and the Android app.
// - BitwardenLogo / BitwardenLogoBeta: padlock + "Edge IT Vault" wordmark (popup and sign-in header).
//   The wordmark uses tw-fill-marketing-logo, so it is navy in light mode and white in dark mode.
// - BitwardenShield, SideNavLogo(Beta), ImportBitwardenIcon, BitwardenIcon: the padlock tile alone.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../../", import.meta.url));
const dir = join(root, "libs/assets/src/svg/svgs");

const E =
  '<path d="M341.67,92.33l-.25.55h-.95c.4-.17.8-.36,1.2-.55Z"/>' +
  '<path d="M245.54,159.06c25.19-6.65,52.12-16.1,79.28-27.94l-12.61,27.94h-66.67Z"/>' +
  '<path d="M356.16,59.43l-14.49,32.9-.25.55h-86.62l-11.84,32.7c-16.18,3.41-31.24,5.37-44.43,5.71l31.29-71.86h126.34Z"/>' +
  '<polygon points="384.07 0 369.1 33.93 237.76 33.93 250.35 0 384.07 0"/>';

const padlock =
  '<rect width="460" height="460" rx="84" fill="#06004F"/>' +
  '<path d="M138 205V147.6a92 92 0 0 1 184 0V205" fill="none" stroke="#A9BCF5" stroke-width="38" stroke-linecap="round"/>' +
  '<rect x="76.7" y="195.5" width="306.7" height="226.2" rx="42.2" fill="#436BE2"/>' +
  `<g transform="translate(-31.89 236.71) scale(0.8984)" fill="#fff">${E}</g>`;

const tile = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 460" fill="none"><title>Edge IT Vault</title>${padlock}</svg>`;

// Padlock tile on the left, two-line wordmark on the right.
const lockup =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1240 460" fill="none"><title>Edge IT Vault</title>' +
  padlock +
  '<g class="tw-fill-marketing-logo" font-family="Inter, \'Instrument Sans\', Helvetica, Arial, sans-serif" font-weight="800">' +
  '<text x="530" y="215" font-size="190" letter-spacing="-4">Edge IT</text>' +
  '<text x="534" y="400" font-size="150" font-weight="600" letter-spacing="2">Vault</text>' +
  "</g></svg>";

const files = {
  "bitwarden-logo.icon.ts": ["export const BitwardenLogo", lockup],
  "bitwarden-logo-beta.icon.ts": ["export const BitwardenLogoBeta", lockup],
  "bitwarden-icon.ts": ["export const BitwardenIcon", tile],
  "import-bitwarden.icon.ts": ["export const ImportBitwardenIcon", tile],
  "shield.ts": ["const BitwardenShield", tile, "BitwardenShield"],
  "side-nav-logo.ts": ["const SideNavLogo", tile, "SideNavLogo"],
  "side-nav-logo-beta.ts": ["const SideNavLogoBeta", tile, "SideNavLogoBeta"],
};

for (const [file, [decl, art, reexport]] of Object.entries(files)) {
  let out = `import { svg } from "../svg";\n\n${decl} = svg\`\n  ${art}\n\`;\n`;
  if (reexport) out += `\nexport { ${reexport} };\n`;
  writeFileSync(join(dir, file), out);
}
console.log(`wrote ${Object.keys(files).length} logo SVGs`);
