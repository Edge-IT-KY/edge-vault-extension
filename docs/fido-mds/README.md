# FIDO Metadata Service listing

Sites name a passkey by the provider ID (AAGUID) sent when it is created. Ours is
`07ede726-39a8-4708-8f6a-35631c3c697d` (`AAGUID` in
`libs/common/src/platform/services/fido2/fido2-authenticator.service.ts`). Never change it, and use the same one in every
Edge IT Vault app. Sites look the name and logo up in the FIDO Metadata Service, so the ID has to be listed there.

Status (2026-12-25): the MDS account for Edge IT is registered, the email is confirmed and the terms are accepted. On
2026-12-23 sign-in said "Account pending approval by your organization". The entry is not submitted yet. Only Jeff signs
in and submits, and Jeff sees the filled-in entry and says yes first.

- `metadata.json`: the entry's values, logos included, ready to paste.
- `logo-light.svg`, `logo-dark.svg`: the same logos as files (SVG Tiny PS, as FIDO requires).

## Steps (Jeff)

1. Wait for the account to be approved. FIDO's portal guides say a vendor admin or a FIDO MDS admin approves new
   users. If it stays pending, ask <support@mymds.fidoalliance.org>.
2. Sign in at <https://mymds.fidoalliance.org> and open **Metadata Management** > **Add New** > **Sample FIDO2 Non-CTAP**.
3. In the sample, set these fields to the values in `metadata.json`: `aaguid`, `friendlyNames`, `description`,
   `authenticationAlgorithms`, `providerLogoDark`, `providerLogoLight`, `icon` and `iconDark` (add the last two if the
   sample lacks them). Delete `cxConfigURL` and leave the rest alone.
4. Select **Analyze**, then **Save** once it passes. The entry shows as **New** and can still be edited or deleted.
5. Select the entry, then **Publish** and **Confirm**. A FIDO admin approves it and emails the result. Check everything
   first: a published entry cannot be deleted, and only a few fields (names, description, logos, version) can be changed
   without asking FIDO.

Cost: FIDO's metadata pages, vendor guide and submission terms state no fee, and the guide says certification is not
required for a listing. Stop if anything asks for payment.

Instructions followed:

- <https://github.com/passkeydeveloper/passkey-authenticator-aaguids/wiki/FIDO-MDS-Migration>
- <https://fidoalliance.org/mds-portal-user-guide-for-vendor-admins/> (approval, `icon`, publishing)

## What to expect

- Until the entry is listed, and each site refreshes its copy, new passkeys show a generic name.
- Passkeys saved before this change keep the old label on the site. They still sign in.
- `description` names no platform, because every Edge IT Vault app shares this ID and entry. The browser extension sends
  it from 2026.12.4, the Android app from 0.5.5 and the iPhone app from 0.3.11.
