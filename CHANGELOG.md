# Changelog

Every change to the Edge IT Vault extension gets a version number and an entry here.

- **Major** (1.0.0): the first store release, or changes that need people to do something differently.
- **Minor** (0.2.0): new features.
- **Patch** (0.1.1): fixes, upstream merges, small wording changes.

Bump the version in `package.json`, `apps/browser/package.json`, `apps/browser/src/manifest.json` and
`apps/browser/src/manifest.v3.json`, then add an entry at the top of this file.

## 0.2.0 (2026-12-02)

- New: client user guides in `docs/guides/` in the Edge IT letterhead style (navy header, white emblem, #436BE2 accent, Archivo + Instrument Sans, address and phone footer), as HTML pages plus printable US Letter PDFs in `docs/guides/pdf/`:
  1. Install Edge IT Vault in Chrome or Edge
  2. Sign in to Edge IT Vault (invitation, single sign-on, master password)
  3. Move your saved passwords into Edge IT Vault (CSV export from Chrome/Edge, import, secure delete of the CSV)
  4. Set up your emergency access backup (opt-in takeover access for vault-recovery@edgeitky.com)
- New: `node scripts/edge/build-guides.mjs` regenerates the PDFs after a guide is edited.
- `package-lock.json` now carries the extension workspace version too (it was left at 0.1.0).
- No extension code changes.

## 0.1.1 (2026-12-02)

- Toolbar and store icons redrawn: bright blue (#436BE2) tile with a large white "E" letterform, instead of the small emblem on a dark navy tile that was unreadable at 16 px. Regenerate with `node scripts/edge/make-icons.mjs`.

## 0.1.0 (2026-12-02)

First fork of the browser extension from upstream release `browser-v2026.11.0` (GPL-3.0 code only).

- New: Chrome and Edge extension (Manifest V3) named **Edge IT Vault**. It connects by default to https://vault.edgeitky.com (Vaultwarden). The "Self-hosted server" option on the login screen still works for another server.
- New: Edge IT emblem, icons and navy `#06004F` / accent `#436BE2` colors. All 64 language files, the manifest, page titles, menus and links use the Edge IT name; help and legal links go to edgeitky.com.
- New: `npm run package` builds the Chrome and Edge zips (`dist/`). The Build workflow does the same on every pull request. The Back up to R2 workflow copies source and zips to the `edge-code-backups` bucket.
- Removed: all Bitwarden-licensed code (`bitwarden_license/`), the web, desktop and CLI apps, upstream store listings and CI.
- Import from the Chrome/Edge passwords CSV and from the vault's own JSON/CSV export works as upstream (importer tests pass).
- Not published to any browser store yet.
