# Store listing text

Source of truth for the Chrome Web Store and Microsoft Edge Add-ons listings. Paste from here; change the text here first
when a listing changes. Nothing is submitted or changed in a store without Jeff's yes.

## Status

| Store | Status |
| --- | --- |
| Chrome Web Store | Public. Extension ID `mjkfmlojnmdjlciehjfplbbmalfamhgm`. Every version merged to main uploads and is submitted by itself (`publish-chrome.yml`). |
| Microsoft Edge Add-ons | First submission by hand (Jeff), steps in the project folder `edge-store/SUBMIT-STEPS.md`. Later versions upload by themselves once `publish-edge.yml` is set up (see below). |

## Shared details (both stores)

| Item | Value |
| --- | --- |
| Name | Edge IT Vault |
| Short description (manifest `extDesc`, 132 chars max) | Edge IT Vault: the password manager for Edge IT clients. Passwords and passkeys, synced to vault.edgeitky.com. |
| Category | Productivity |
| Language | English (the extension ships 64 UI languages) |
| Website | https://edgeitky.com |
| Support | https://edgeitky.com/contact, Support@EdgeITKY.com, (502) 473-5500 |
| Privacy policy URL | https://github.com/Edge-IT-KY/edge-vault-extension/blob/main/PRIVACY.md |
| Source code | https://github.com/Edge-IT-KY/edge-vault-extension |
| Price | Free |

## Detailed description

As submitted to Chrome on 2026-12-02. Use the same text for Edge (Edge wants at least 250 characters; this is well over).

```
Edge IT Vault is the password manager Edge IT provides to its clients. It keeps your logins, passkeys, cards and secure notes in an encrypted vault and fills them in for you on the websites you use.

For Edge IT clients: you need an Edge IT Vault account on vault.edgeitky.com. Your Edge IT administrator sets this up and sends you an invitation. If you are not an Edge IT client, contact Edge IT at Support@EdgeITKY.com or (502) 473-5500.

What it does
- Autofill usernames and passwords on websites, from the toolbar, the right-click menu or the inline menu on login fields
- Save new logins as you sign in, and update them when you change a password
- Passkeys: save and use passkeys for sites that support them
- Password generator for strong, unique passwords
- Cards, identities and secure notes
- Sign in with your email and master password, or with single sign-on
- Share items with your team through your organization's collections

Security
- Your vault is encrypted on your device before it is synced. Edge IT cannot read it.
- Data syncs only to vault.edgeitky.com, Edge IT's own server.
- No ads, no analytics, no tracking.

Open source
Edge IT Vault is free software under the GPL-3.0 license, based on the open-source Bitwarden browser extension and not affiliated with or endorsed by Bitwarden, Inc. Source code: https://github.com/Edge-IT-KY/edge-vault-extension

Support: Support@EdgeITKY.com, (502) 473-5500, https://edgeitky.com/contact
```

The only change from the submitted text is "Sign in with your email and master password, or with single sign-on", which
spells out that password login works alongside single sign-on (turned on 2026-12-03). Use it at the next update.

## Single purpose

```
Edge IT Vault is a password manager: it stores the user's logins, passkeys, cards and notes in an encrypted vault on vault.edgeitky.com and fills them into websites.
```

## Permission justifications

| Permission | Justification |
| --- | --- |
| activeTab | Read the login form on the current tab when the user clicks the toolbar button so the matching login can be filled. |
| alarms | Schedule vault sync and the automatic lock after the timeout the user sets. |
| clipboardRead | Paste a copied one-time code or value into a vault item the user is editing. |
| clipboardWrite | Copy a username, password or code to the clipboard when the user asks, and clear it again after a set time. |
| contextMenus | Right-click menu to fill a login, copy a password or generate a password on the current page. |
| idle | Lock the vault when the computer is idle or locked, as the user configures. |
| offscreen | Clipboard access and cryptography work that a Manifest V3 service worker cannot do on its own. |
| scripting | Inject the autofill script into the page to fill the login the user picks. |
| sidePanel | Optional side panel view of the vault. |
| storage | Store the encrypted vault and settings locally. |
| tabs | Know the current tab's address so the extension can suggest the logins saved for that site. |
| unlimitedStorage | Large vaults with many items and attachments can exceed the default local storage limit. |
| webNavigation | Detect page loads and frames so autofill works on multi-step and framed login pages. |
| webRequest | Detect submitted logins so the extension can offer to save or update them. |
| webRequestAuthProvider | Fill HTTP basic-auth prompts with the saved login. |
| notifications | Show notices such as a completed save or a sync problem. |
| nativeMessaging (optional) | Only if the user turns on unlock with the desktop app's biometrics. Asked at that time. |
| privacy (optional) | Only if the user chooses to turn off the browser's built-in password manager so it does not compete with the vault. Asked at that time. |
| Host permission (all sites) | A password manager has to detect and fill login forms on any website the user visits. |

Remote code: none. The extension does not load or run code from remote servers.

## Data-use disclosures

- Collected: personally identifiable information, authentication information, financial and payment information (cards
  the user saves), website content (login forms read on the device for autofill).
- Not collected: health, personal communications, location, web history, user activity.
- Certifications: not sold to third parties; not used or transferred for purposes unrelated to the single purpose; not
  used or transferred to determine creditworthiness or for lending.
- Where data goes: encrypted vault data to vault.edgeitky.com only. Optional, user-started features contact Have I Been
  Pwned (hash prefix only) and the email-alias service the user picks. Details in `PRIVACY.md`.

## Graphics

Files are in the project folder `chrome-store/`, generated from the real extension.

| Asset | Size | Status |
| --- | --- | --- |
| Store icon | 128x128 | Ready: `apps/browser/store/icons/chrome-icon128.png` (also `chrome-store/store-icon-128.png`) |
| Screenshots | 1280x800 | Ready: `screenshot-1-welcome.png`, `screenshot-2-sign-in.png`. Optional third: vault list from a test account with no real data. |
| Small promo tile | 440x280 | Ready: `small-promo-tile-440x280.png` |
| Edge store logo | 300x300 | Ready: `apps/browser/store/icons/windows-icon300.png` |
| Marquee tile, video | | Not used |

## Microsoft Edge Add-ons

Partner Center: https://partner.microsoft.com/dashboard/microsoftedge/overview

1. Upload the Edge zip from `npm run package` (`dist/edge-it-vault-<version>-edge.zip`).
2. Availability: Public, all markets (the Chrome listing is public too). Hidden is the Edge version of Unlisted.
3. Properties: category Productivity; privacy policy URL, website and support from the table above; "requires a
   personal information" = yes.
4. Store listing (English): the description and short description above, the 300x300 logo, the screenshots and the
   440x280 tile. Search terms (up to 7): `password manager`, `passwords`, `passkeys`, `autofill`, `Edge IT`, `vault`,
   `password generator`.
5. Notes for certification: same test account and instructions as the Chrome "Test instructions" tab (Jeff enters the
   credentials himself), plus: "Open source under GPL-3.0, source at https://github.com/Edge-IT-KY/edge-vault-extension."
6. Edge assigns its own extension ID after upload. Add it to the deploy scripts' Edge parameters.
7. Automatic updates after that first version: Partner Center > Publish API > Create API credentials, run
   `tools/Set-EdgeSecrets.ps1` (sets the EDGE_CLIENT_ID and EDGE_API_KEY secrets in the GitHub environment
   `edge-store`, limited to `main`; run the publish workflow from `main`), and put the Product ID (Extension
   overview) in `EDGE_PRODUCT_ID` in `.github/workflows/publish-edge.yml`. From then on every version merged to main
   uploads and is submitted by itself, like Chrome. The API key expires (Partner Center shows the date): make a new
   one and run the script again.

## Accounts

- Chrome Web Store developer account: registered and paid (2026-12-02).
- Microsoft Partner Center (Edge Add-ons): free; Jeff creates it with the Edge IT work account. Turn on 2-step
  verification.
