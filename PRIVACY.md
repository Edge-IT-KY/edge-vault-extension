# Edge IT Vault browser extension: privacy policy

Last updated: December 2, 2026

This policy covers the Edge IT Vault browser extension for Google Chrome and Microsoft Edge, published by Edge IT, LLC
("Edge IT", "we"). For everything else Edge IT does, see the [Edge IT Privacy Policy](https://edgeitky.com/pp).

## What the extension does

Edge IT Vault is a password manager. It stores your logins, passkeys, cards, identities and notes in your vault and
fills them into websites when you ask it to. It is open source (GPL-3.0):
https://github.com/Edge-IT-KY/edge-vault-extension

## Where your data goes

- **Your vault server.** Your vault items are encrypted on your device with a key derived from your master password
  before they leave the browser. The encrypted vault is synced to the server you sign in to, which is
  `vault.edgeitky.com` (operated by Edge IT) unless you choose another server on the login screen. Edge IT cannot read
  the contents of your vault.
- **Account information.** To sign you in, the extension sends your email address and authentication data to that
  server. If you use single sign-on, you sign in with your organization's identity provider.
- **Website icons.** To show website icons next to your items, the extension asks the vault server's icon service for
  the icon of each saved website's domain.
- **Optional features you turn on yourself.**
  - *Check for exposed passwords* sends the first 5 characters of a SHA-1 hash of the password (never the password
    itself) to the Have I Been Pwned service (`api.pwnedpasswords.com`), only when you run the check.
  - *Email forwarding aliases* in the username generator contact the forwarding service you pick (for example
    SimpleLogin or Firefox Relay), using your own API key, only when you generate an alias.

## What the extension reads in your browser

To offer autofill, the extension reads the login forms and page address of the sites you visit, in your browser. That
information is used on your device to match vault items to the page. It is not sent to Edge IT or anyone else.

## What we do not do

- No advertising, no analytics or tracking scripts, and no selling or sharing of your data.
- Your data is not used for any purpose other than running the password manager, and not for credit or lending
  decisions.
- The extension does not load or run code from remote servers.

## Keeping and deleting data

Your encrypted vault stays on the vault server for as long as you have an account. You can delete items, or ask your
Edge IT administrator to delete your account, at any time. Removing the extension deletes its local data from your
browser.

## Contact

Edge IT, LLC, 108 Daventry Lane, Suite 101, Louisville, KY 40223
Email: Support@EdgeITKY.com, phone (502) 473-5500
