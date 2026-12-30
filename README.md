# Edge IT Vault browser extension

Chrome and Microsoft Edge extension (Manifest V3) for **Edge IT Vault**. It connects by default to
[https://vault.edgeitky.com](https://vault.edgeitky.com), Edge IT's Vaultwarden server (unmodified server image).

Version **0.1.1**. Licensed under **GPL-3.0** ([LICENSE_GPL.txt](LICENSE_GPL.txt)). Not yet published to any browser store.

## Attribution

This is a fork of the open-source browser extension in the [`bitwarden/clients`](https://github.com/bitwarden/clients)
repository, taken from release tag `browser-v2026.11.0` (GPL-3.0 code only). The upstream copyright and GPL-3.0 terms
apply to everything derived from it; see [LICENSE.txt](LICENSE.txt) and [LICENSE_GPL.txt](LICENSE_GPL.txt). This project is
not affiliated with, endorsed by or sponsored by the upstream project or its owners. The upstream names, logos and icons
are not used in the product.

## Build

Requirements: Node 24 or newer (see `.nvmrc`), npm 11.

```powershell
npm ci --ignore-scripts
npm run package          # builds Chrome and Edge, writes dist/edge-it-vault-<version>-chrome.zip and -edge.zip
```

One browser only: `node scripts/edge/package.mjs chrome` (or `edge`). The unzipped build is in `apps/browser/build`.
To try it, open `chrome://extensions` (or `edge://extensions`), turn on Developer mode, and choose **Load unpacked** on that folder.

A quick browser check of the built popup (title, branding, no upstream name): `node scripts/edge/smoke-test.mjs`.

CI: the **Build** workflow builds both zips on every pull request and uploads them as an artifact. The **Back up to R2**
workflow copies the source and the latest zips to the Edge IT R2 bucket `edge-code-backups` (needs the
`CLOUDFLARE_API_TOKEN` secret in the GitHub environment `cloudflare`, limited to `main`;
run it and the Chrome publish workflow from `main`).

## What changed vs upstream

Kept deliberately small so new upstream releases can be merged. Everything below is a change from tag `browser-v2026.11.0`.

| Area            | Change                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Removed         | `bitwarden_license/` (Bitwarden-licensed code), `apps/web`, `apps/desktop`, `apps/cli`, `e2e`, `.storybook`, upstream CI workflows, issue templates, CODEOWNERS, store listings and screenshots, upstream docs, Electron dependencies. `libs/` is kept whole.                                                                                                                             |
| Default server  | `libs/common/src/platform/services/default-environment.service.ts`: the only built-in region is `vault.edgeitky.com` (base, api, identity, icons, webVault, notifications all on that origin). `isCloud()` is false so Bitwarden billing and premium-purchase screens stay hidden. The login screen's **Self-hosted server** option is untouched, so another server can still be entered. |
| Names and text  | Every `message` and `description` in `apps/browser/src/_locales/*/messages.json` (all 64 locales) says "Edge IT Vault". Manifest `short_name`, `author`, `homepage_url`, action titles, HTML page titles, context-menu title, badge title, About dialog.                                                                                                                                  |
| Links           | Upstream help, legal, download and marketing links point to edgeitky.com (`/contact`, `/terms`, `/pp`). The post-install page opens `vault.edgeitky.com`.                                                                                                                                                                                                                                 |
| Menus           | Removed the settings entries "Download apps" and "More from ..." and the About page "rate in store" row.                                                                                                                                                                                                                                                                                  |
| Logos and icons | `libs/assets/src/svg/svgs/*` logo modules now draw the Edge IT emblem (same export names). All icon PNGs in `apps/browser/src/images` and `apps/browser/store/icons` are generated by `scripts/edge/make-icons.mjs`.                                                                                                                                                                      |
| Colors          | `libs/components/src/tw-theme.css`: brand scale remapped to navy `#06004F` and accent `#436BE2`.                                                                                                                                                                                                                                                                                          |
| Version         | `0.1.0` in `package.json`, `apps/browser/package.json` and both manifests.                                                                                                                                                                                                                                                                                                                |
| Tooling         | `scripts/edge/` (rebrand, icons, package, smoke test), `.github/workflows/`, `tools/`. `npm run package` builds the zips.                                                                                                                                                                                                                                                                 |

### Left as upstream on purpose

These are internal and are not shown to users. Changing them would make every upstream merge conflict.

- npm scope `@bitwarden/*` and code identifiers, message keys (for example `saveToBitwarden`) and comments.
- Request headers `Bitwarden-Client-Name` and `Bitwarden-Client-Version` that Vaultwarden expects.
- `data-bwignore` and `data-bwautofill` page attributes.
- Test fixtures and Storybook mock data.
- Firefox add-on id in the manifest (Firefox is not built here).
- Phishing blocker data URLs (`assets.bitwarden.com`) in `apps/browser/src/dirt/phishing-detection/phishing-resources.ts`. The feature is off by default (feature flag `phishing-detection`) and Vaultwarden does not switch it on.
- A few illustration images (carousel and health-tab pictures) that still show the upstream UI.

## Import and export

Importing works as upstream: **Settings > Import items** accepts the Chrome and Edge passwords CSV (`chromecsv`, `edgecsv`) and
the vault's own JSON export (`bitwardenjson`, `bitwardencsv`). The importer tests for these formats pass
(`cd libs/importer && npx jest src/importers/chrome-csv-importer.spec.ts src/importers/bitwarden`).
Note: the upstream "import straight from the browser profile" loader only exists in the desktop app, so the extension uses file import.

## Rebase on a new upstream release

Upstream is `https://github.com/bitwarden/clients` (tags look like `browser-v2026.12.0`). Our history does not contain
upstream history, so we apply the upstream _diff between two release tags_ instead of merging.

```powershell
git remote add upstream https://github.com/bitwarden/clients.git   # once
git fetch --depth 1 upstream tag browser-v2026.11.0 tag browser-v2026.12.0
git checkout -b chore/upstream-2026.12.0
# Apply upstream's changes, but only for paths we keep (drops bitwarden_license, other apps, store assets, .github):
git diff browser-v2026.11.0 browser-v2026.12.0 -- apps/browser libs package.json tsconfig.base.json ":!apps/browser/store" ":!apps/browser/crowdin.yml" | git apply --3way
# Re-run the rebrand scripts: they are safe to repeat and catch any new upstream strings and links
npm run rebrand
node scripts/edge/make-icons.mjs
git status    # resolve conflicts (usually manifest.json, default-environment.service.ts, tw-theme.css)
```

Then:

1. Resolve conflicts and keep our side for the table above.
2. `grep -rIi bitwarden apps/browser/src/_locales | grep -v '"[A-Za-z]*": {'` should print nothing; fix anything new.
3. Set the version back to ours (`0.x.y`, not the upstream number) in both manifests and both `package.json` files.
4. `npm install --package-lock-only --ignore-scripts`, `npm run package`, `node scripts/edge/smoke-test.mjs`.
5. Add a `CHANGELOG.md` entry that names the upstream tag, open a pull request.

If a new upstream release adds a file under `bitwarden_license/` that `apps/browser` now imports, the build will fail on that
import. Remove or stub that feature; do not copy Bitwarden-licensed code into this repository.

## Releasing

Versions are Year.Month.Revision (e.g. 2026.12.1, then 2026.12.2; the revision restarts at 1 each month). Every change
runs `node tools/set-version.mjs` with no argument (it updates both `package.json` files, both manifests and
`package-lock.json`) and adds a `CHANGELOG.md` entry. Work on a branch, open a pull request, merge into `main`. After
merging, tag `vYYYY.M.R` and attach the zips from the Build workflow.

Store submission is manual and not done yet. See [docs/STORE-LISTING.md](docs/STORE-LISTING.md) for the text and assets each store needs.
