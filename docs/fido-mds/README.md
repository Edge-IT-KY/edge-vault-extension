# FIDO Metadata Service listing

Sites name a passkey by the provider ID (AAGUID) sent when it is created. Ours is
`07ede726-39a8-4708-8f6a-35631c3c697d` (`AAGUID` in
`libs/common/src/platform/services/fido2/fido2-authenticator.service.ts`). Never change it, and use the same one in every
Edge IT Vault app. Sites look the name and logo up in the FIDO Metadata Service, so the ID has to be listed there.

Not submitted yet. Only Jeff registers the account, accepts the terms and submits.

- `metadata.json`: the entry's values, logos included, ready to paste.
- `logo-light.svg`, `logo-dark.svg`: the same logos as files (SVG Tiny PS, as FIDO requires).

## Steps (Jeff)

1. Register at <https://mymds.fidoalliance.org/register> with the company email, read and accept the terms, and wait for
   the approval email.
2. Open <https://mymds.fidoalliance.org/metadata-management> > **Add New** > **Sample FIDO2 Non-CTAP**.
3. In the sample, set these fields to the values in `metadata.json`: `aaguid`, `friendlyNames`, `description`,
   `authenticationAlgorithms`, `providerLogoDark` and `providerLogoLight`. Delete `cxConfigURL`, leave the rest alone,
   and submit.

Cost: FIDO's metadata pages, vendor guide and submission terms state no fee, and the guide says certification is not
required for a listing. The registration form itself was not checked: stop if it asks for payment.

Instructions followed: <https://github.com/passkeydeveloper/passkey-authenticator-aaguids/wiki/FIDO-MDS-Migration>

## What to expect

- Until the entry is listed, and each site refreshes its copy, new passkeys show a generic name.
- Passkeys saved before this change keep the old label on the site. They still sign in.
- `description` names no platform, because every Edge IT Vault app shares this ID and entry. The Android app sends it from
  0.5.5. The iPhone app probably still sends the upstream ID (not checked).
