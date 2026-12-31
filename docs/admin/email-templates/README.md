# Vault email templates

`vault.edgeitky.com` runs the official, unmodified Vaultwarden image. Edge IT branding for its emails is a set of
override files in `/opt/vaultwarden/data/templates/email/` on the VPS: the header, footer and footer text, plus seven
button templates recoloured from the stock ones. Those ten live only on the server.

This folder holds the overrides for the stock emails that still said "Vaultwarden" (checked against 1.38.0):

| File | Email |
|---|---|
| `sends_otp.hbs`, `sends_otp.html.hbs` | Verification code for a **Send** that only named email addresses may open |
| `twofactor_email.hbs`, `.html.hbs` | Sign-in code when two-step login by email is on |
| `protected_action.hbs`, `.html.hbs` | Code that confirms a protected action in the account |
| `invite_accepted.hbs`, `.html.hbs` | Tells the inviter that someone accepted an organization invite |
| `invite_confirmed.hbs`, `.html.hbs` | Tells the person they were confirmed in the organization |
| `smtp_test.hbs`, `.html.hbs` | Test email sent from the admin page |

They are the stock 1.38.0 files with the product name changed to "Edge IT Vault" (and small wording to fit). The header and
footer come from the branded overrides already on the server.

## Put it live (Build and Deploy, on the vault VPS as root)

There are two scripts: `apply-sends-otp-email.sh` (the two `sends_otp` files) and `apply-stock-emails.sh` (the other
ten). They do not depend on each other. Copy the script and its `.hbs` files into one folder, then (shown for the
second script; the first takes the same options):

    bash apply-stock-emails.sh            # dry run
    bash apply-stock-emails.sh --apply    # copies the files, restarts the vault, rolls back if a check fails
    bash apply-stock-emails.sh --undo     # removes its files and restarts

Restarting the vault takes a few seconds. After a Vaultwarden upgrade, compare these files with the new stock ones.

## The "change email" invite

The HTML part of `change_email_invited` is one of the recoloured templates on the server and still said "Vaultwarden";
its plain-text part had no override. `apply-change-email-invited.sh` renames that sentence in the server's HTML file
(a copy goes to `/opt/vaultwarden/backups/`) and adds `change_email_invited.hbs`. Copy both files into one folder and
run it like the others: dry run, `--apply`, `--undo`.
