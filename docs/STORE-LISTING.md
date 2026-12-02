# Store listing text and assets still needed

Nothing has been submitted. Prepare these before submitting zips to the Chrome Web Store and Microsoft Edge Add-ons.
Draft wording below is a starting point; Jeff approves the final text.

## Text (both stores)

| Item | Limit | Draft |
| --- | --- | --- |
| Name | 45 chars (Chrome) | Edge IT Vault |
| Short description (manifest `extDesc`) | 132 chars | Edge IT Vault: the password manager for Edge IT clients. Passwords and passkeys, synced to vault.edgeitky.com. |
| Detailed description | 16,000 chars (Chrome) | NEEDED. Cover: what it is (Edge IT's password manager, GPL-3.0 open source), who it is for (Edge IT clients with an account on vault.edgeitky.com), autofill, passkeys, password generator, import from Chrome/Edge CSV, and how to get an account. |
| Category | pick one | Productivity (Chrome) / Productivity (Edge) |
| Language | | English (the extension ships 64 UI languages) |
| Support URL / email | | NEEDED (suggest https://edgeitky.com/contact, support@edgeitky.com) |
| Website URL | | https://edgeitky.com |
| Privacy policy URL | required, the extension handles passwords | NEEDED: a page on edgeitky.com that says what is sent where (only to vault.edgeitky.com; nothing to third parties; no analytics) |
| Terms URL (optional) | | https://edgeitky.com/terms |
| Source code URL (Edge) | | https://github.com/Edge-IT-KY/edge-vault-extension |

## Permission justifications (Chrome asks for each)

Draft one or two sentences each for: `activeTab`, `alarms`, `clipboardRead`, `clipboardWrite`, `contextMenus`, `idle`, `offscreen`,
`scripting`, `sidePanel`, `storage`, `tabs`, `unlimitedStorage`, `webNavigation`, `webRequest`, `webRequestAuthProvider`, `notifications`,
optional `nativeMessaging` and `privacy`, and host access `https://*/*`, `http://*/*` (autofill on any site). Also a single-purpose statement
("Store and autofill passwords from the user's Edge IT Vault") and the "no remote code" declaration.

## Data-use disclosures

Chrome "Privacy practices" tab and Edge equivalents: data collected = authentication information, personally identifiable information
(vault items entered by the user), website content (for autofill). Sold: no. Used for unrelated purposes: no. Used for credit or lending: no.
All traffic goes to vault.edgeitky.com.

## Graphics

| Asset | Size | Status |
| --- | --- | --- |
| Store icon | 128x128 PNG | Ready: `apps/browser/store/icons/chrome-icon128.png` |
| Screenshots | 1280x800 or 640x400, 1 to 5 (Chrome), up to 10 (Edge) | NEEDED: capture from the real extension (login, vault list, autofill menu, generator, import) |
| Small promo tile | 440x280 | NEEDED |
| Marquee promo tile | 1400x560 (Chrome, optional) | NEEDED if wanted |
| Edge large tile | 300x300 (Edge) | Ready: `apps/browser/store/icons/windows-icon300.png` |
| Promo video (optional) | YouTube link | optional |

## Accounts and fees

- Chrome Web Store developer account (one-time registration fee) and a verified publisher contact email.
- Microsoft Partner Center account for Edge Add-ons (free).
- 2-step verification on both accounts.
