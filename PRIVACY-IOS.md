# Edge IT Vault for iPhone and iPad: privacy policy

Last updated: December 15, 2026

This policy covers the Edge IT Vault app for iPhone and iPad (bundle ID `com.edgeitky.vault`) and its AutoFill, share
and action extensions, published by Edge IT, LLC ("Edge IT", "we"). The browser extension has its own policy in
[PRIVACY.md](PRIVACY.md) and the Android app in [PRIVACY-ANDROID.md](PRIVACY-ANDROID.md). For everything else Edge IT
does, see the [Edge IT Privacy Policy](https://edgeitky.com/pp).

## What the app does

Edge IT Vault is a password manager. It stores your logins, passkeys, cards, identities and notes in your vault and
fills them into apps and websites when you ask it to. It is open source (GPL-3.0) and based on the open-source Bitwarden
iOS app. It is not affiliated with or endorsed by Bitwarden, Inc.

## Where your data goes

- **Your vault server.** Your vault items are encrypted on your device with a key derived from your master password
  before they leave the device. The encrypted vault is synced to `vault.edgeitky.com`, which Edge IT operates. Edge IT
  cannot read the contents of your vault.
- **Account information.** To sign you in, the app sends your email address and authentication data to the vault
  server. Your name is stored with your account. If you use single sign-on ("Log in with your work account"), you
  sign in with your organization's Microsoft account, under Microsoft's privacy terms.
- **Device information.** When you sign in, the app registers your device with the vault server: a random identifier
  the app creates, the device model and the app type. This lets you and your administrator see where you are signed in
  and approve or end sessions.
- **Notifications.** If you allow notifications, the app sends the vault server the push token Apple gives it, so the
  server can tell the app to sync or show a sign-in approval request. Notifications go through Apple's push service and
  never contain vault contents.
- **Website icons.** To show icons next to your items, the app asks the vault server's icon service for the icon of
  each saved website's domain. You can turn this off in Settings > Appearance.
- **Optional features you turn on yourself.**
  - *Check for exposed passwords* sends the first 5 characters of a SHA-1 hash of the password (never the password
    itself) to the Have I Been Pwned service (`api.pwnedpasswords.com`), only when you run the check.
  - *Email forwarding aliases* in the username generator contact the forwarding service you pick, using your own API
    key, only when you generate an alias.

## What stays on your device

- **AutoFill.** When you fill a login, iOS tells the AutoFill extension the website or app you are using. This is
  used on your device to match vault items. It is not sent to Edge IT or anyone else.
- **Camera.** Used only when you scan a QR code to add a verification code (TOTP) or scan a payment card. Images are
  not stored or sent.
- **Face ID and Touch ID.** Handled by iOS. The app never receives your biometric data.

## What we do not do

- No advertising, no analytics, no crash reporting services and no tracking.
- No selling or sharing of your data with third parties.
- Your data is not used for any purpose other than running the password manager.

## Keeping and deleting data

Your encrypted vault and account stay on the vault server for as long as you have an account. You can delete items
at any time.

**Deleting your account:** in the app, go to Settings > Account security > Delete account. You can also sign in at
https://vault.edgeitky.com and use Settings > My account > Delete account, or email Support@EdgeITKY.com and we will
delete it for you within 30 days. Deleting your account permanently removes your vault, your account information and
your registered devices from the vault server. Encrypted server backups are overwritten in the normal backup cycle.
If your account belongs to an organization, your administrator can also remove it.

Deleting the app deletes its local data from your device.

## Children

The app is meant for businesses and their staff and is not directed at children.

## Contact

Edge IT, LLC, 108 Daventry Lane, Suite 101, Louisville, KY 40223
Email: Support@EdgeITKY.com, phone (502) 473-5500
