# Vault email templates

`vault.edgeitky.com` runs the official, unmodified Vaultwarden image. Edge IT branding for its emails is a set of
override files in `/opt/vaultwarden/data/templates/email/` on the VPS: the header, footer and footer text, plus seven
button templates recoloured from the stock ones. Those ten live only on the server.

This folder holds the override added for Vaultwarden 1.38.0:

| File | Email |
|---|---|
| `sends_otp.hbs`, `sends_otp.html.hbs` | Verification code for a **Send** that only named email addresses may open |

They are the stock 1.38.0 files with the product name changed to "Edge IT Vault". The header and footer come from the
branded overrides already on the server.

## Put it live (Build and Deploy, on the vault VPS as root)

Copy `apply-sends-otp-email.sh` and both `.hbs` files into one folder, then:

    bash apply-sends-otp-email.sh            # dry run
    bash apply-sends-otp-email.sh --apply    # copies the files, restarts the vault, rolls back if a check fails
    bash apply-sends-otp-email.sh --undo     # removes the two files and restarts

Restarting the vault takes a few seconds. After a Vaultwarden upgrade, compare both files with the new stock ones.
