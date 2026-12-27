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

## Signed-in side menus (C6)

The white Edge IT logo is hard to see on the light-theme Admin Console menu and tiny on a closed menu.
`apply-side-nav-logo.sh` adds one stylesheet, `edge-side-nav.css`. Copy both files into one folder, then run it with no
option (dry run), `--apply` or `--undo`. It reloads Caddy, not Vaultwarden. The backup goes to
`/opt/vaultwarden/backups/<time>-side-nav-logo/`. If you edit the `.css` file, update `CSS_MD5` in the script.

## Create account screen

"Already have an account? Log in" is dark text on the navy page. `apply-signup-link.sh` adds one stylesheet,
`edge-signup-link.css`. Run it the same way, with both files in one folder. The backup goes to
`/opt/vaultwarden/backups/<time>-signup-link/`. If you edit the `.css` file, update `CSS_MD5` in the script.

## Signed-in screens (C6)

The Invite members box asks for a "Bitwarden account", and so do many other signed-in messages, because the web vault's
message files carry that name. `apply-admin-names.sh` rewrites all of them once, in every language, compresses them and
saves them in `branding/admin-names3/`, where Caddy hands them out as they are. (Rewriting on every request made the
English file 695 KB and 4 to 6 seconds on the live server.)

It builds from the files as the site serves them, so wording added by earlier rules (the English setup-extension page:
"Edge IT Support", edgeitky.com) is kept. `--apply` over an older version replaces it; `--undo` removes it altogether.

    bash apply-admin-names.sh            # dry run: builds aside, changes nothing
    bash apply-admin-names.sh --apply    # backs up the Caddyfile, checks size, speed and content, rolls back on failure
    bash apply-admin-names.sh --undo     # roll back

The backup goes to `/opt/vaultwarden/backups/<time>-admin-names/`. It reloads Caddy, not Vaultwarden. Browsers keep the
web vault's files for a week, so it also points the stale `@main_js` message file line at the current build and adds
`-names3` to the main script's `?v=edgeN` number. Open pages pick it up on their next reload, within about 10 minutes.

**After a Vaultwarden upgrade** the block no longer answers, so the new build's own files are served (stock names back,
nothing broken). Run `--undo` and apply again. Change `VER` in the script whenever the rewritten files change.

Names that stay on purpose: "Bitwarden Authenticator", "Bitwarden CLI" and "Bitwarden Directory Connector" are separate
programs, and web addresses such as bitwarden.com are unchanged. Not covered: e-mails the server sends.
