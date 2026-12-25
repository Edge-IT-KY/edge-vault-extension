# Web vault: stock names on the signed-out screens

`vault.edgeitky.com` runs the official, unmodified Vaultwarden 1.38.0 web vault. Its signed-out screens put
"Vaultwarden Web" and a Bitwarden/Vaultwarden disclaimer in the footer, and name the logo "Vaultwarden" /
"Bitwarden logo" for screen readers and hover tips. `edge-name-branding.js` removes the two footer items and renames
the labels to "Edge IT Vault". The version number stays.

## Why the disclaimer can go (checked 2026-12-24)

- The web vault is GPL-3.0. GPL section 5(d) is about "Appropriate Legal Notices" (copyright, no warranty, license).
  The disclaimer is none of those, and nothing is modified or passed on: a script only changes what the page shows.
- [Bitwarden's trademark guidelines](https://github.com/bitwarden/server/blob/main/TRADEMARK_GUIDELINES.md) require a
  trademark notice from people licensed to use the marks. Taking the names off the screen uses no mark.

## Put it live (Build and Deploy, on the vault VPS as root)

Copy `apply-name-branding.sh` and `edge-name-branding.js` into one folder, then:

    bash apply-name-branding.sh            # dry run
    bash apply-name-branding.sh --apply    # backs up the Caddyfile, checks, rolls back if a check fails
    bash apply-name-branding.sh --undo     # roll back

The backup goes to `/opt/vaultwarden/backups/<time>-name-branding/`. Then retest C1 with Ctrl+F5: no
Bitwarden or Vaultwarden name on sign-in or single sign-on, version number still in the footer.

After a Vaultwarden upgrade, check C1 again: the script finds the footer by the web vault's own element names.
If you edit the `.js` file, update `JS_MD5` in the script and the `?v=` number.

## "Page not found" footer (C4)

The 404 page is a Vaultwarden server template, not part of the web vault, and its footer reads
"Vaultwarden (unofficial Bitwarden® server)". `apply-404-footer.sh` hides it with one rule added to
`branding/edge-pages.css`, which Caddy already loads on that page. No Caddyfile change, reload or restart. The text is
hidden, not deleted: it is still in the page source, but not shown or read out by screen readers.

    bash apply-404-footer.sh            # dry run: also checks the live page loads edge-pages.css
    bash apply-404-footer.sh --apply    # backs up the file, checks, rolls back if a check fails
    bash apply-404-footer.sh --undo     # roll back

## Two-step and redirect pages (C4)

`webauthn-connector.html`, its fallback and mobile versions and the three redirect pages are static files with
"Bitwarden" tab titles (some also label the logo "Bitwarden" or "Vaultwarden"). `apply-connector-titles.sh` adds one
marked Caddy rewrite that matches only those six pages and uses "Edge IT Vault". It reloads Caddy, not Vaultwarden.

    bash apply-connector-titles.sh            # dry run: shows the live titles and the Caddyfile change
    bash apply-connector-titles.sh --apply    # backs up the Caddyfile, checks, rolls back if a check fails
    bash apply-connector-titles.sh --undo     # roll back

## Sign-in screens on phones (C1)

The web vault asks browsers for a page 1010px wide, so phones show the sign-in screen at under half size.
`edge-phone-viewport.js` changes only that viewport setting: device width on the signed-out screens (sign-in, single
sign-on, create account, hint, recovery, lock), and the stock 1010px again in the signed-in vault, which is a desktop
layout. Copy `apply-phone-viewport.sh` and `edge-phone-viewport.js` into one folder, then:

    bash apply-phone-viewport.sh            # dry run
    bash apply-phone-viewport.sh --apply    # backs up the Caddyfile, checks, rolls back if a check fails
    bash apply-phone-viewport.sh --undo     # roll back

It adds one script tag next to the extension-popup tag. The backup goes to
`/opt/vaultwarden/backups/<time>-phone-viewport/`. Then retest C1 by emulating a phone (an iframe ignores the viewport
setting). After a Vaultwarden upgrade, check it again: the script tells the screens apart by the web vault's own element
names (`bit-landing-layout`, `bit-layout`). If you edit the `.js` file, update `JS_MD5` in the script.

## Signed-in screens (C6)

The Invite members box asks for a "Bitwarden account", and so do many other signed-in messages, because the web vault's
message files carry that name. The tab titles say "Vaultwarden Web". `apply-admin-names.sh` adds one marked Caddy block
that rewrites those files as they are served, in every language, to "Edge IT Vault". It also renames the entry an
authenticator app creates for two-step login (new set-ups only). The files on disk and anything people saved are not
touched.

    bash apply-admin-names.sh            # dry run
    bash apply-admin-names.sh --apply    # backs up the Caddyfile, checks, rolls back if a check fails
    bash apply-admin-names.sh --undo     # roll back

The backup goes to `/opt/vaultwarden/backups/<time>-admin-names/`. It reloads Caddy, not Vaultwarden. Browsers keep the
web vault's files for a week, so the block also makes the page ask for them under a new address (`?edge=1`); open pages
pick it up on their next reload, within about 10 minutes. If you change a rewrite later, raise that number.

Names that stay on purpose: "Bitwarden Authenticator", "Bitwarden CLI" and "Bitwarden Directory Connector" are separate
programs, and web addresses such as bitwarden.com are unchanged. Not covered: e-mails the server sends, and the logo
drawing in the side menu (a picture, not text).

After a Vaultwarden upgrade, run `--undo` and then the dry run: it stops if the main script no longer has the words it
looks for.

## Logo on the signed-in side menus (C6)

The signed-in side menus show the white Edge IT logo. The Admin Console menu is pale in the light theme, so the logo
all but disappears, and on any closed menu the full logo is squeezed too small to read. `edge-side-nav.css` puts a navy
tile behind the Admin Console logo (light theme only) and shows the emblem alone on closed menus. Copy
`apply-side-nav-logo.sh` and `edge-side-nav.css` into one folder, then:

    bash apply-side-nav-logo.sh            # dry run
    bash apply-side-nav-logo.sh --apply    # backs up the Caddyfile, checks, rolls back if a check fails
    bash apply-side-nav-logo.sh --undo     # roll back

The backup goes to `/opt/vaultwarden/backups/<time>-side-nav-logo/`. Then retest C6 with Ctrl+F5 in both themes, menu
open and closed. After a Vaultwarden upgrade, check it again: the rules go by the web vault's own element and class
names. If you edit the `.css` file, update `CSS_MD5` in the script.

## "Log in" line on the create account screen

"Already have an account? Log in", under the card on `#/signup`, takes the theme's dark text colors but sits on the
navy page, so in the light theme it can hardly be read. `edge-signup-link.css` gives that line light colors. Copy
`apply-signup-link.sh` and `edge-signup-link.css` into one folder, then:

    bash apply-signup-link.sh            # dry run
    bash apply-signup-link.sh --apply    # backs up the Caddyfile, checks, rolls back if a check fails
    bash apply-signup-link.sh --undo     # roll back

The backup goes to `/opt/vaultwarden/backups/<time>-signup-link/`. Then retest `#/signup` with Ctrl+F5, on a desktop
and a phone, without sending the form. After a Vaultwarden upgrade, check it again: the rules go by the web vault's
own element names. If you edit the `.css` file, update `CSS_MD5` in the script.
