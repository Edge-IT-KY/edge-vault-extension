# Vault server settings

## Account recovery on Vaultwarden 1.38.0

1.38.0 changed the default of `ENFORCE_SINGLE_ORG_WITH_RESET_PW_POLICY` to `true`. With that default the vault refuses
to turn on **Account recovery administration** for an organization that does not have **Single organization** on, so the
automatic turn-on fails for every new client. Organizations that already have recovery on are not affected.

Setting it to `false` keeps the behaviour the vault had on 1.37.5. The trade-off: a person can belong to two
organizations and be enrolled in account recovery in one, and an Owner or Admin of that one can reset their master
password. Keep client users as User or Manager.

Turning on **Single organization** instead is not used here: it revokes members (not Owners or Admins) who also belong
to another organization, and stops them joining a second one.

### Put it live (Build and Deploy, on the vault VPS as root)

    bash apply-account-recovery-setting.sh            # dry run
    bash apply-account-recovery-setting.sh --apply    # backs up vaultwarden.env, restarts, rolls back if a check fails
    bash apply-account-recovery-setting.sh --undo     # roll back

Then press **Turn on everywhere** in Commander (Admin, Vault resets): every organization should succeed.
