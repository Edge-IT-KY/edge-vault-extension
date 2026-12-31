# Changelog

Every change to the Edge IT Vault extension gets a version number and an entry here.

Versions are Year.Month.Revision (e.g. 2026.12.1, then 2026.12.2; the revision restarts at 1 each month, no leading
zeros). Run `node tools/set-version.mjs` with no argument to set the next version in `package.json`,
`apps/browser/package.json`, both manifests and `package-lock.json`, then add an entry at the top of this file.

## Documents only (2026-12-31, change email invite)

- `docs/admin/email-templates`: the "Your Email Change" email to an invited address says "Edge IT Vault" in both parts.
  Not live until `apply-change-email-invited.sh` is run on the vault server. No extension change.

## Documents only (2026-12-30, other stock emails)

- `docs/admin/email-templates`: Edge IT Vault versions of the email sign-in code, protected-action code, invite
  accepted, invite confirmed and SMTP test emails, which otherwise say "Vaultwarden". Not live until
  `apply-stock-emails.sh` is run on the vault server. No extension change.

## Documents only (2026-12-30, Send code email)

- `docs/admin/email-templates`: Edge IT Vault version of the Send verification-code email added in Vaultwarden 1.38.0,
  which otherwise says "Vaultwarden". Not live until its apply script is run on the vault server. No extension change.

## Documents only (2026-12-30, trial setup go-live)

- Admin runbook section 10: the ordered steps to switch on the trial setup page, and how to use it. No extension
  change.

## Documents only (2026-12-30, invite permission wording)

- Admin runbook: the invite box's permission is under **More settings** and starts as **View items**; the steps now say
  to change it to **Edit items**. No extension change.

## 2026.12.10 (2026-12-30)

- Fixes to handling of multiple accounts.

## CI only (2026-12-30, store credentials)

- The Edge publish job takes its credentials from a GitHub environment, and the setup script and docs say so. No
  extension change, no version bump.

## Documents only (2026-12-30, guide links)

- The links in the guides overview PDF now open the guides on edgeitky.com/vault. Before, they pointed to files on the
  computer that built the PDF. `build-guides.mjs` now stops if a guide has a link that would not work in a PDF.
  No extension change.

## Documents only (2026-12-30, free trial procedure)

- Admin runbook section 9 covers the sign-up sheet, noting the first sign-in date and turning access off. No extension
  change.

## Documents only (2026-12-30, free trial preparation)

- New user guide 5, **Take your passwords with you** (export). Admin runbook section 9 covers taking a trial sign-up,
  recording its dates and what to do if the company doesn't continue. No extension change.

## Test builds only (2026-12-29, demo sign-in)

- A build made with `EDGE_TEST_BUILD=1` has a **Use demo account** button on the sign-in and lock screens, read from a
  `demo-account.json` the tester adds to the unpacked folder (`docs/TESTING-DEMO-ACCOUNT.md`). Store zips do not
  contain the code, and the Build and publish workflows check that. No version change.

## 2026.12.9 (2026-12-29)

- The "Update existing login" pop-up now also offers **Save as new login**, and shows the username typed on the page (or
  "not detected"). Saving as new leaves every saved login unchanged; with no username detected, the editor opens so you
  can add it first.

## Documents only (2026-12-29, Edge install step)

- User guide 1 now has separate Chrome and Microsoft Edge install steps, including **Allow extensions from other
  stores** in Edge, to match the web install page. No extension change.

## Documents only (2026-12-29, saving logins)

- User guide 1 now warns to check the username before clicking Update in the save pop-up, and how to get an old
  password back from Password history. No extension change.

## CI only (2026-12-27, backup job)

- Tightened when the Back up to R2 workflow runs after a Build. No extension change.

## CI only (2026-12-27, store publish workflows)

- Removed unused automatic-run steps from the two store publish workflows (they are started by the daily release or by hand) and updated the script comments. No extension change.

## Documents only (2026-12-27, cleanup)

- Removed `docs/portal/` and `scripts/edge/build-portal.mjs`, and the Build step that packaged them. The published
  client pages at edgeitky.com/vault live in the website's repository.
- `docs/admin/server-settings/apply-account-recovery-setting.sh`: the check that the setting took effect can no longer
  fail by chance. No change on the server.
- `docs/admin/web-branding/README.md` now covers the side menu logo and create account scripts. No extension change.

## 2026.12.8 (2026-12-27)

- Account recovery enrollment is more reliable when more than one account is signed in.
- CI only: new `Secret scan` workflow (gitleaks on the commits each push or pull request adds).

## Documents only (2026-12-25, setup page wording)

- `docs/admin/web-branding/apply-admin-names.sh` now builds from the files as the site serves them, which restores the
  "Edge IT Support" / edgeitky.com tip on the setup-extension page. Not live until run on the server. No extension
  change.

## Documents only (2026-12-25, signed-in names, ready-made files)

- `docs/admin/web-branding/apply-admin-names.sh` now rewrites the message files once and serves them compressed instead
  of rewriting each request, which made sign-in slow. It also checks size and speed. Not live until run on the server.
  No extension change.

## Documents only (2026-12-25, signed-in names, second try)

- `docs/admin/web-branding/apply-admin-names.sh` now fits the server's existing rules: it only rewrites the message
  files, repairs the stale message file address rule, and marks the main script address so browsers fetch again. Not
  live until run on the server. No extension change.

## Documents only (2026-12-25, create account screen)

- Added `docs/admin/web-branding/apply-signup-link.sh`: makes "Already have an account? Log in" readable on the web
  vault's create account screen (it was dark text on the navy page). Not live until run on the server. No extension
  change.

## Tools only (2026-12-25, store sends once a day)

- Chrome and Edge are no longer sent to the stores after every merge; the daily release (or a person) starts it (Jeff's
  release rule).
- Chrome: a version that is waiting for review is no longer cancelled, except with `replace_pending` for urgent fixes.

## Unreleased (2026-12-25)

- Changed: the extension now locks after 4 hours without use instead of 15 minutes, so the master password is asked
  for much less often on a computer (Jeff's choice, 2026-12-25). It still locks when the browser restarts, and an
  organization's vault timeout policy can still shorten it. The Android and iPhone apps stay at 15 minutes. Code:
  `libs/common/src/edge/edge-locked-settings.ts`.

## Documents only (2026-12-25, FIDO listing)

- `docs/fido-mds`: the steps now match FIDO's portal guide (account approval, Analyze, Save, Publish), the status is
  current, and the iPhone app is noted as sending Edge IT Vault's ID. `metadata.json` gains `icon` and `iconDark`, which
  the portal asks for. No extension change.

## Documents only (2026-12-24, signed-in names)

- Added `docs/admin/web-branding/apply-admin-names.sh`: takes "Bitwarden" and "Vaultwarden" out of the signed-in web
  vault (Invite members box and other messages, tab titles, two-step entry name). Not live until run on the server. No
  extension change.
- `apply-connector-titles.sh` now places its rule above other marked rules, so undoing one never removes another.

## Documents only (2026-12-24, side menu logo)

- Added `docs/admin/web-branding/apply-side-nav-logo.sh` and `edge-side-nav.css`: the white Edge IT logo stays readable
  on the web vault's light-theme Admin Console menu and on closed side menus. Not live until run on the server. No
  extension change.

## Documents only (2026-12-24, sign-in on phones)

- Added `docs/admin/web-branding/apply-phone-viewport.sh` and `edge-phone-viewport.js`: the web vault's signed-out
  screens fit phone width; the signed-in vault keeps its desktop layout. Not live until run on the server. No extension
  change.

## Documents only (2026-12-24, two-step pages)

- Added `docs/admin/web-branding/apply-connector-titles.sh`: takes "Bitwarden" out of the tab titles and logo labels of
  the web vault's two-step and redirect pages. Not live until run on the server. No extension change.

## Documents only (2026-12-24, 404 footer)

- Added `docs/admin/web-branding/apply-404-footer.sh`: takes the Vaultwarden and Bitwarden footer off the web vault's
  "Page not found" page. Not live until run on the server. No extension change.

## Documents and server script: account recovery on Vaultwarden 1.38.0 (2026-12-24)

- Added `docs/admin/server-settings`: a script that sets `ENFORCE_SINGLE_ORG_WITH_RESET_PW_POLICY=false`, so account
  recovery can be turned on for new client organizations again.
- Admin runbook (HTML and PDF): what was reproduced on 1.38.0, including that the Commander reset button fails for
  accounts created on 1.38.0 and the web vault's Recover account still works.
- The extension did not change, so there is no version bump.

## Documents only: admin runbook (2026-12-24)

- The admin runbook (HTML and PDF) now says the server runs Vaultwarden 1.38.0 with web vault 2026.11.5 (checked live),
  not 1.37.5. Facts that were read in the 1.37.5 source are marked as not re-checked.
- Added a warning that 1.38.0 by default expects the Single organization policy before account recovery can be turned on.
- Same version fix in `docs/admin/web-branding/README.md`.
- The extension did not change, so there is no version bump.

## Documents only (2026-12-24, web vault)

- Added `docs/admin/web-branding`: a script and installer that take the Vaultwarden and Bitwarden names off the web
  vault's signed-out screens (footer lines and logo labels). Not live until run on the server. No extension change.

## 2026.12.7 (2026-12-25)

- The vault now locks 4 hours after it was last used, instead of 15 minutes. Restarting the browser still locks it.

## 2026.12.6 (2026-12-23)

- Removed "Create account": accounts are by invite.

## Documents only (2026-12-24)

- Guide 3 (and its web copy in `docs/portal`): the import step said Settings > Vault > Import. The extension's menu is
  Settings > **Vault options** > Import. PDF rebuilt. No extension change.
- Guide 1 (HTML and PDF) and the `docs/portal` Install page described the old icon, a white E on a blue tile. They now
  describe the current one, a blue padlock with a white E on a navy tile, which looks gray until you sign in.
- The live copies are in the edgeitky-site repo and are not changed here. The extension itself did not change, so there
  is no version bump.

## 2026.12.5 (2026-12-23)

- Safari: removed the "incoming network connections" entitlement (`com.apple.security.network.server`) from the Mac
  extension. Nothing in it listens for connections, and Apple's review rejected 2026.12.2 for asking for it. Outgoing
  connections are unchanged.

## Documents only (2026-12-23)

- Guide 2 (HTML and PDF) said nobody can reset a master password, then said Edge IT can. Version 0.10.1 added account
  recovery but left the old line in. It now says one thing: Edge IT can't see your master password, but can set a new
  one if account recovery was on for your account before you forgot it, and you keep everything in your vault.
- Same fix in the `docs/portal` Sign in and Help pages. The live copies are in the edgeitky-site repo and are not
  changed here. The extension itself did not change, so its version stays 2026.12.4 and nothing goes to the stores.
- Guide 4 (HTML and PDF) and the `docs/portal` Emergency access page now also say a reset only works if account recovery
  was on before you forgot your master password.

## 2026.12.4 (2026-12-22)

- Changed: new passkeys identify themselves with Edge IT Vault's own provider ID instead of the upstream one, so sites
  stop calling them by the upstream name. Sites show a generic name until the ID is listed with the FIDO Metadata
  Service; the listing files and steps are in `docs/fido-mds`.
- Passkeys already saved still sign in and keep their old label on the site.

## Documents only (2026-12-22)

- `PRIVACY-ANDROID.md`: matches the current Android app. The accessibility service (removed in Android 0.2.4) and the
  in-app Delete account (removed in Android 0.2.7) are gone; accounts are deleted from the web vault or by emailing
  support. The extension itself did not change, so its version stays 2026.12.3 and nothing goes to the stores.

## 2026.12.3 (2026-12-22)

- Fixed: the autofill menu in the login box said "No saved logins for this site" while right-click > Autofill login
  showed the login and filled it. One failed refresh stopped the menu's login list from ever refreshing again until the
  browser restarted, so every site looked empty. A failed refresh is now logged and the next one works.
- Fixed: a saved login whose authenticator key is not valid caused such a failure. The login is now listed, just
  without a code.

## 2026.12.2 (2026-12-21)

- Edge Add-ons: the first version is submitted in Partner Center, so `publish-edge.yml` now has the product ID
  (fb453cf8-5ed8-4fda-b96c-03763e8d9e95). New versions upload to Edge Add-ons by themselves once the
  `EDGE_CLIENT_ID` and `EDGE_API_KEY` secrets are set (`tools/Set-EdgeSecrets.ps1`).
- Bangla and Hindi: the upstream name, written in those scripts, is replaced with Edge IT Vault everywhere
  (extension name, description and app text). The Hindi description is shortened to fit Safari's 112-character limit.

## 2026.12.1 (2026-12-20)

- Version numbers are now Year.Month.Revision, like every other Edge IT app (this release follows 0.13.0).
- New `tools/set-version.mjs` sets the next version everywhere it lives.
- The vault server now sees a current client version, so items that need a newer client (such as SSH keys) are no
  longer hidden, and the extension keeps working once the server stops accepting old clients.

## 0.13.0 (2026-12-20)

Brings the extension in line with the Android app (0.2.7) and the iPhone app (0.2.0).

- Locked settings: the vault locks after 15 minutes (an organization's vault timeout policy can still make it shorter
  or log out instead) and copied passwords are cleared from the clipboard after 1 minute. Settings > Account security
  and Settings > Autofill show a note that Edge IT sets these instead of the choices.
- Removed: Send (tab and pages) and Export vault. Edge IT shares passwords with the Commander's one-time password
  links instead. Old links to those pages open the vault.
- Unit tests run with the Edge IT settings off (`test.setup.ts`), so upstream specs keep checking upstream
  behaviour; new specs cover the locked settings and the removed-feature guard.

## 0.12.5 (2026-12-20)

- **Upstream update:** merged Bitwarden browser-v2026.11.2 (from 2026.11.0). Brings upstream fixes including cipher decrypt fixes, P-384 passkey support and a fix for one bad tab blocking extension startup.
- Merged as one ordinary commit with the import commit `25fb378` as the base. Upstream history is NOT added to this repo (it would bring in the non-GPL `bitwarden_license` history); the next upstream merge uses browser-v2026.11.2 as its base the same way.
- Kept the fork GPL-only: upstream's web, desktop, CLI, e2e, CI, `.storybook` and `bitwarden_license` files were left out, as in the original import.
- Edge changes carried over: vault.edgeitky.com as the only built-in server (upstream's new Gov region dropped), recovery auto-enroll provider (upstream deleted the old password-reset enrollment provider next to it), Edge help links moved with upstream's relocated fingerprint dialog, registration page and new HTTP-auth warning dialog, branded card pages now read upstream's new `state()` signal.
- Re-ran `rebrand-locales.mjs` and `rebrand-links.mjs`; `rebrand-links.mjs` now leaves `fillassist.bitwarden.com` (autofill rules download) alone. The smoke test clicks the Log in button by role, since upstream's intro screen changed.

## 0.12.4 (2026-12-20)

No change to the extension's behaviour.

- **CI:** the Build workflow now runs every unit test (extension and shared libs, about 24,400) and lints the Edge IT code (`apps/browser/src/edge`, `scripts/edge`, `tools`) with ESLint and Prettier, and runs the store-publish tool tests.
- **Tests:** six tests that still expected Bitwarden help links now expect `edgeitky.com/contact` (what `rebrand-links.mjs` sets). The Keeper import copy test reads the extension's English strings instead of the removed web app's. `libs/components` no longer looks for the upstream `.storybook` folder, which this fork does not have. The password-strength timing test warms zxcvbn up and compares the oversized password with scoring the capped prefix, instead of a fixed 1 second that a busy CI runner went over. An autofill shadow-root test checks every scan after the shadow root appears, not only the last one, which a busy runner could run once more.
- **Lint:** a root `tailwind.config.js` again (browser only), so the ESLint Tailwind rules work. Edge IT scripts and tools are formatted with Prettier.

## 0.12.3 (2026-12-17)

- **Safari build only:** App Store Connect also limits the extension name to 40 characters per language (five translations were 41-44). The Safari build now uses the English name ("Edge IT Vault") for those, the same way as the description in 0.12.2. Chrome and Edge builds are unchanged.

## 0.12.2 (2026-12-17)

- **Safari build only:** App Store Connect refused the first Mac upload because the extension description was longer than 112 characters in 27 languages (Apple's Safari limit; Chrome allows 132). The Safari build now uses the English description for those languages (`webpack.base.js`, `_locales` copy). Chrome and Edge builds are unchanged.

## 0.12.1 (2026-12-17)

Microsoft Edge and Safari (Jeff, 2026-12-17: "Go"). No change to the extension's behaviour.

- **Edge Add-ons:** new workflow `publish-edge.yml` (logic and tests `tools/edge-publish.mjs`, `tools/edge-publish.test.mjs`) uploads every version merged to main to Microsoft Edge Add-ons and submits it for certification, like Chrome. It stays switched off (warns and skips) until the first version is submitted by hand in Partner Center, `EDGE_PRODUCT_ID` is filled in, and `tools/Set-EdgeSecrets.ps1` has stored the API credentials (`EDGE_CLIENT_ID`, `EDGE_API_KEY`). Steps in `docs/STORE-LISTING.md`.
- **Safari:** the Safari app wrapper is back (`apps/browser/src/safari`, removed in 0.1.0), rebranded: app "Edge IT Vault" (`com.edgeitky.vault-safari`), extension `com.edgeitky.vault-safari.extension`, Edge IT team, padlock app icon, macOS 12 or later, Edge IT wording in the app window and menus. The Mac App Store build, signing and upload run in the edge-vault-ios repo ("Safari app (Mac App Store)" workflow), which holds the Apple keys; it builds `npm run build:prod:safari` from this repo's main branch.

## 0.12.0 (2026-12-16)

Autofill fixes after Jeff reported glitches in Chrome (codes not filling, the menu popping up on boxes that are not sign-in boxes).

- **Sign-in codes:** the Edge IT Vault menu now offers "Fill verification code" on code boxes it used to skip, such as Microsoft's sign-in code page (`name="otc"`, placeholder "Code") and plain "Code"/"PIN" boxes sized for a code (4 to 10 characters or a number keypad). Filling from the menu, right-click or the popup uses the same rules. Card security codes, zip/postal, promo, coupon and recovery codes are excluded.
- **Fewer popups:** identity and card suggestions are now off by default, so the menu no longer opens on newsletter email boxes, address, name, phone or card boxes. Anyone who wants them can switch them back on under Settings > Autofill ("Display identities as suggestions", "Display cards as suggestions"). Sign-up forms still get the password generator on the new-password box.
- A card security code box is no longer mistaken for a sign-in code box.
- Code: `isLikelyOneTimeCodeField` / `isNotOneTimeCodeField` in `autofill/utils/qualification.ts`; defaults in `autofill-settings.service.ts` and `autofill-overlay-content.service.ts`. Internal fill-assist sentinel URL restored to the upstream value (never fetched; fixes three unit tests).

## 0.11.5 (2026-12-15)

- New `PRIVACY-IOS.md`: privacy policy for the Edge IT Vault iPhone and iPad app, linked from its App Store listing (https://github.com/Edge-IT-KY/edge-vault-extension/blob/main/PRIVACY-IOS.md). Same practices as Android; iOS AutoFill, Face ID/Touch ID, camera (QR codes and payment cards) and Apple push notifications described.
- No change to the extension itself (same code as 0.11.4).

## 0.11.4 (2026-12-13)

- Locked message in the autofill menu reformatted (Jeff asked for this): a bold heading "Edge IT Vault is locked" with a smaller grey line under it, "Enter your master password to see your logins.", then the **Unlock Edge IT Vault** button. Before, it was one long 16px sentence that wrapped across three or four lines in narrow login fields.
- Code: optional `title` on `InlineMenuPrompt` (`content/components/inline-menu/prompt.ts`), new string `edgeVaultLockedTitle`, same layout in the non-Lit fallback (`list.scss`).

## 0.11.3 (2026-12-12)

- Clearer message when the vault is locked (Jeff asked for this). The autofill menu that drops down from a login field now says "Edge IT Vault is locked. Enter your master password to see your saved logins." with an **Unlock Edge IT Vault** button, instead of "Unlock your account to view autofill suggestions" / "Unlock account". The button opens the extension so people can enter their master password.
- Right-click menu: when locked, the Autofill entry says "Edge IT Vault is locked: unlock to fill"; when signed out, "Signed out of Edge IT Vault: log in to fill".
- When the vault is unlocked and nothing matches the site, the menu says "No saved logins for this site" (was "No items to show"), so the two cases can't be confused. The locked state never lists items or shows the no-logins message (it never did: the locked menu is a separate screen).
- Signed out completely: the extension does not run on web pages at all (upstream design), so the drop-down menu does not appear; the toolbar icon shows the signed-out state and the right-click menu says to log in.
- English (en, en_GB, en_IN) text only; no code change.

## 0.11.2 (2026-12-09)

- Automatic Chrome Web Store upload switched on: the store publisher ID (3c58abd9-80e2-4b54-9820-aa4d6dcb6360, from the dashboard address Jeff sent) is now set in `publish-chrome.yml`. This release is the first one the workflow uploads and submits by itself.
- The service account box lives under the dashboard's **Settings** page, not Account.
- No change to the extension itself (same code as 0.11.0).

## 0.11.1 (2026-12-08)

- Every new version is now uploaded to the Chrome Web Store and submitted for review automatically (Jeff asked for this). New workflow `.github/workflows/publish-chrome.yml` runs after every successful Build on main; `tools/cws-publish.mjs` uses the Chrome Web Store API v2 as the Edge IT service account (key read from R2, never in the repo). It skips a version the store already has, never goes backwards, and replaces an older version that is still waiting for review. Google still reviews each version; it goes live by itself once approved.
- One-time setup Jeff does: enable the Chrome Web Store API in the Google Cloud project, add the service account in the store dashboard (Settings page), and give Claude the publisher ID.
- No change to the extension itself (same code as 0.11.0).

## 0.11.0 (2026-12-08)

- Automatic account recovery enrollment: right after someone signs in or unlocks with their master password, the extension enrolls them in account recovery in every organization whose "Account recovery administration" policy has automatic enrollment on and where they aren't enrolled yet. This covers people who joined before the policy was turned on (Vaultwarden itself only enrolls people when they accept an invite). Nothing is shown; failures are logged and never block sign-in or unlock. It sends the same request as the web vault's "Enroll in account recovery" (the user key encrypted with the organization's public key, plus the master password hash the server requires).
- Code: `libs/common/src/auth/edge-recovery-auto-enroll/` (`EdgeRecoveryAutoEnrollService`), called from the login success handler and the lock screen's master password unlock.
- Tested: unit tests, and the built extension against a real Vaultwarden 1.37.5: a member who joined before the policy signed in, came out enrolled, and an account recovery reset of that member worked.
- Runbook section 6: setup per organization is now just adding the reset account as Admin (gateway 1.47.0 turns the policy on by itself).

## 0.10.1 (2026-12-08)

- Forgotten master passwords: Edge IT can now reset a client's master password from the Commander (Admin › Vault resets, gateway 1.46.0) using Vaultwarden's account recovery, and the client keeps their whole vault. Emergency access stays as an extra, opt-in backup.
- Wording updated to match: the emergency access prompt in the popup no longer says the master password can't be reset; Guide 2, Guide 4 and the portal Sign in and Emergency access pages now say to call Edge IT first.
- Admin runbook: new section 6 (turn on account recovery per organization, add the reset account as Admin, reset from the Commander, the web vault's Recover account as fallback) and test steps 11 to 12. Sections renumbered.
- Needs a new Chrome Web Store upload for the popup wording (Jeff's go).

## 0.10.0 (2026-12-05)

- New Edge IT look, matching the vault.edgeitky.com sign-in page and the Android app (0.3.0):
  - Sign-in, unlock and other start pages in the popup now have the navy-to-royal-blue gradient with soft glows, white headings, and the form on a rounded white card with a soft shadow.
  - Buttons, links and highlights use Edge IT royal blue (#0707A8, the web vault's button color) with navy on hover; illustrations use Edge IT blues instead of teal; greys and dark mode lean toward Edge IT navy.
  - The logo in the popup header is now the padlock with an "Edge IT Vault" wordmark; every other in-extension logo (side nav, import, tiles) is the padlock too. `node scripts/edge/make-logo-svgs.mjs` regenerates them; `make-icons.mjs` now takes the "E" from the padlock art.
- Needs a new Chrome Web Store upload to reach clients (Jeff's go).

## 0.9.0 (2026-12-05)

- New logo: the Edge IT Vault padlock (navy tile, light-blue shackle, blue padlock with the white Edge IT "E"), picked by Jeff. It replaces the plain E tile on the browser toolbar icon (all states: unlocked, locked, logged out, notification dot), the store icons, the small icon inside password fields (autofill menu button) and the "save password" bar.

## 0.8.0 (2026-12-04)

- New: the small icon that appears inside password fields (the autofill menu button, locked and unlocked) and the shield in the "save password" bar now use the Edge IT tile (blue square, white E) instead of the old Bitwarden shield.
- Emergency access wait time is now 1 day (24 hours) instead of 2 days, as Jeff decided: the extension invite, its text, the guide (Guide 4 and PDF) and the admin runbook all match.
- Needs a new Chrome Web Store upload to reach clients.

## 0.7.0 (2026-12-04)

- New: the extension sign-in screen shows a "Set-up guides and help" link (opens https://edgeitky.com/vault/ in a new tab), so clients can reach the install, sign-in, import and emergency access guides from the extension.
- The restyled guides themselves live on edgeitky.com (edgeitky-site `site/vault/`); `docs/portal/` here is no longer the copy that is published, so edit the guides on the website and keep `docs/guides/` for the PDFs.

## 0.6.1 (2026-12-03)

- New: `PRIVACY-ANDROID.md`, the privacy policy for the Edge IT Vault Android app. It lives in this public repo so Google Play can link to it while the Android repo is private.
- No extension code changes.

## 0.6.0 (2026-12-03)

- New: client portal pages in `docs/portal/` (Overview, Install, Sign in, Import passwords, Emergency access, Help), web versions of the user guides in the same Edge IT colors and fonts. They work at phone width and link the printable PDFs.
- New: `node scripts/edge/build-portal.mjs` assembles a ready-to-upload static site in `dist/portal/` (pages plus the PDFs under `pdf/`) and fails on any broken local link. The Build workflow runs it and uploads the site as the `edge-it-vault-portal` artifact.
- Changed: Guide 2 (and its PDF) and the portal Sign in page now cover both ways to sign in: email and master password, or your work account (single sign-on). The portal and guides use "work account" wording only, with no third-party logos.
- No extension code changes.

## 0.5.1 (2026-12-03)

- New: internal admin runbook for vault.edgeitky.com in `docs/admin/vault-admin-runbook.html` (PDF in `docs/admin/pdf/`), Edge IT letterhead style: recovery account setup, client organization and Business passwords collection, inviting and confirming users, accepting emergency access for vault-recovery@edgeitky.com, running a recovery, a throwaway-account test plan, and points still to verify.
- `scripts/edge/build-guides.mjs` now also renders `docs/admin/*.html`.
- No extension code changes.

## 0.5.0 (2026-12-03)

- New: opt-in emergency access prompt. The first time a signed-in user opens the vault on vault.edgeitky.com, Edge IT Vault explains lockout recovery and asks whether to add `vault-recovery@edgeitky.com` as a **Takeover** emergency contact with a **2-day** wait (matching user guide 4).
  - Nothing is sent unless the user clicks **Turn on emergency access** and then confirms. The extension then sends the invitation; the user still confirms Edge IT in the web vault (Settings > Emergency access) after Edge IT accepts, as in guide 4.
  - **Not now** asks again in 7 days. **Don't ask again** stops it for good. Users who already have the recovery contact, the recovery account itself, and accounts on any other server never see it.
  - Never blocks the vault: if the server can't be reached or emergency access is off, the user goes straight in.
  - Code in `apps/browser/src/edge/popup/emergency-access/`. The address, wait time and snooze are constants in `edge-emergency-access.constants.ts`.

## 0.3.1 (2026-12-03)

- `docs/STORE-LISTING.md` now holds the final listing text that was submitted to the Chrome Web Store (description, single purpose, permission justifications, data-use disclosures, graphics), the submission status and extension ID, and the steps for an Edge Add-ons listing. The description notes that email and master password sign-in works alongside single sign-on.
- No extension code changes.

## 0.3.0 (2026-12-02)

- New: client user guides in `docs/guides/` in the Edge IT letterhead style (navy header, white emblem, #436BE2 accent, Archivo + Instrument Sans, address and phone footer), as HTML pages plus printable US Letter PDFs in `docs/guides/pdf/`:
  1. Install Edge IT Vault in Chrome or Edge
  2. Sign in to Edge IT Vault (invitation, single sign-on, master password)
  3. Move your saved passwords into Edge IT Vault (CSV export from Chrome/Edge, import, secure delete of the CSV)
  4. Set up your emergency access backup (opt-in takeover access for vault-recovery@edgeitky.com)
- New: `node scripts/edge/build-guides.mjs` regenerates the PDFs after a guide is edited.
- No extension code changes.

## 0.2.0 (2026-12-02)

- New: `deploy/` PowerShell scripts for Windows (see `deploy/README.md`). Logs go to `C:\temp`.
  - `Deploy-EdgeVault.ps1` sets the extension's managed server URL (`environment.base`) for Chrome and Edge, and optionally force-installs it and turns off the browser's own password saving. It saves a snapshot first and supports `-WhatIf`. Extension IDs and update URLs are parameters, because the extension is not in a store yet.
  - `Rollback-EdgeVault.ps1` restores everything from that snapshot, or removes the Edge IT Vault entries for an extension ID.
  - `Import-BrowserPasswords.ps1` guides a user through exporting browser passwords to CSV and importing them into the vault, then overwrites and deletes the CSV. It never reads the browser password store.
- The extension code is unchanged; it already honors the `environment.base` managed policy.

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
