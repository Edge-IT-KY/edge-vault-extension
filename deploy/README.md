# Edge IT Vault deployment scripts

Windows PowerShell scripts that set up the Edge IT Vault extension in Chrome and Edge, move a
user's saved browser passwords into the vault, and undo the setup. Every script writes a log to
`C:\temp` and none of them asks for a password.

| Script | What it does | Run as |
| --- | --- | --- |
| `Deploy-EdgeVault.ps1` | Sets the vault server URL policy for the extension, and optionally force-installs it and turns off the browser's own password saving. Saves a snapshot first. | Admin or SYSTEM (`-Scope Machine`, default) |
| `Rollback-EdgeVault.ps1` | Puts back everything the deploy changed, from its snapshot. Without a snapshot, removes the Edge IT Vault entries for an extension ID. | Same as the deploy |
| `Import-BrowserPasswords.ps1` | Guided: the user exports passwords from Chrome or Edge to a CSV, imports it into the vault, then the script securely deletes the CSV. | The signed-in user |

## Before you deploy: extension IDs

Edge IT Vault is not in the Chrome Web Store or Edge Add-ons yet, so it has no store extension ID.
The scripts take the IDs as parameters (`-ChromeExtensionId`, `-EdgeExtensionId`) and have no
defaults. Fill them in once the store listings exist. Chrome and Edge give the same extension
different IDs.

Open question: force-installing without a store listing. Chrome and Edge on Windows only
force-install an extension from a self-hosted CRX (`-ChromeUpdateUrl` / `-EdgeUpdateUrl` pointing
at your own update XML) when the computer is domain-joined, Entra-joined with MDM, or enrolled in
Chrome Browser Cloud Management / Edge management. This has not been tested. Until it is, plan on
the store listings.

## Server URL policy (environment.base)

The extension reads its server URL from managed storage, declared in
`apps/browser/src/managed_schema.json` (`environment.base`, plus optional `webVault`, `api`,
`identity`, `icons`, `notifications`, `events`). The deploy script writes it here:

```
HKLM\SOFTWARE\Policies\Google\Chrome\3rdparty\extensions\<chrome id>\policy\environment   base = https://vault.edgeitky.com
HKLM\SOFTWARE\Policies\Microsoft\Edge\3rdparty\extensions\<edge id>\policy\environment    base = https://vault.edgeitky.com
```

The extension applies this URL when it is first installed (`runtime.background.ts`), so the
policy must be in place before the install. With `-ForceInstall` the script writes the URL first
and the force-install entry last. Edge IT Vault already defaults to https://vault.edgeitky.com, so
the policy mainly stops a user from pointing it somewhere else by accident and lets a client use
another server.

Tested on EDG001 (2026-12-02) with the 0.1.1 build loaded unpacked in Edge: with the policy set,
the extension saw the URL in `chrome.storage.managed` and switched itself to that server on first
install. Chrome was tested at the registry level only (branded Chrome no longer loads unpacked
extensions from the command line). Deploy, re-run (no changes), snapshot rollback and rollback by
ID all left `HKLM\SOFTWARE\Policies` identical to how it started.

## Examples

```powershell
# Preview only: shows every registry change, writes nothing
.\Deploy-EdgeVault.ps1 -ChromeExtensionId <id> -EdgeExtensionId <id> -ForceInstall -WhatIf

# Server URL policy for both browsers, force-install, and turn off browser password saving
.\Deploy-EdgeVault.ps1 -ChromeExtensionId <id> -EdgeExtensionId <id> -ForceInstall -DisableBrowserPasswordManager

# Undo the newest deploy on this computer (uses its snapshot in C:\temp)
.\Rollback-EdgeVault.ps1

# Undo without a snapshot (leaves PasswordManagerEnabled alone)
.\Rollback-EdgeVault.ps1 -ExtensionId <chrome id>,<edge id>

# Move a user's Chrome passwords into the vault
.\Import-BrowserPasswords.ps1 -Browser Chrome
```

Exit codes: 0 done, 1 failed (see the log), 2 (import helper only) the user did not confirm the
import, so the CSV was kept.

## Files in C:\temp

- `EdgeVault-Deploy-<time>.log`, `EdgeVault-Rollback-<time>.log`, `EdgeVault-Import-<time>.log`
- `EdgeVault-Deploy-<time>.snapshot.json`: what the deploy changed and what was there before.
  Renamed to `.rolledback.json` after a rollback uses it. It holds policy values only, no secrets.

## What these scripts do not do

- They never read, decrypt or copy the browser's password store. The import helper reads only the
  header line of the CSV the user exported, to check it is the right file.
- They do not enroll anyone in emergency access. That stays an opt-in step the user takes in the
  vault (granted to vault-recovery@edgeitky.com).
- Secure delete overwrites the CSV with random data, renames it and deletes it. On SSDs Windows
  cannot guarantee the old blocks are gone; BitLocker keeps them unreadable.
