# "Use demo account" button (test builds only)

A test build can sign in and unlock with one click. Store and release zips do not contain the code at all, and the
Build and publish workflows fail if they ever do.

## The account

Edge IT Vault item **"Edge IT Vault (Play review)"**. That account must belong to **no organization**.

Never put its email or password in this repo, an issue, a pull request, a CI log or a build. The repo and its CI
artifacts are public.

## Get a test build

- From GitHub: the Build run's `edge-it-vault-test-zip` artifact.
- Or locally: `EDGE_TEST_BUILD=1 node scripts/edge/package.mjs chrome` (PowerShell:
  `$env:EDGE_TEST_BUILD="1"; node scripts/edge/package.mjs chrome`, then `Remove-Item Env:EDGE_TEST_BUILD`).
  The zip is written to `dist/test/`.

## Use it

1. Unzip into a folder and load it with **Load unpacked** (`chrome://extensions` or `edge://extensions`, Developer mode).
2. In that folder, next to `manifest.json`, create `demo-account.json` with the values from the vault item:

   ```json
   { "email": "...", "password": "..." }
   ```

3. Open the extension. **Use demo account** is on the sign-in screen, and on the lock screen (master password view)
   when the locked account is the demo account.

Without the file there is no button. Delete the folder when you finish testing, because the file holds the password in
plain text.
