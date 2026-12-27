#!/usr/bin/env bash
# Vaultwarden 1.38.0 and later refuse to turn on "Account recovery administration" unless the
# organization also has the "Single organization" policy. This puts back the earlier behaviour with
# ENFORCE_SINGLE_ORG_WITH_RESET_PW_POLICY=false in vaultwarden.env. Run it on the vault VPS as root.
#
#   bash apply-account-recovery-setting.sh            dry run: says what it would do, changes nothing
#   bash apply-account-recovery-setting.sh --apply    makes the change, checks it, puts it back if a check fails
#   bash apply-account-recovery-setting.sh --undo     removes only this line
#
# Restarting the vault takes a few seconds. No passwords or tokens are printed.
set -euo pipefail

BASE=${BASE:-/opt/vaultwarden}
URL=${URL:-https://vault.edgeitky.com}
ENVFILE=$BASE/vaultwarden.env
NAME=ENFORCE_SINGLE_ORG_WITH_RESET_PW_POLICY
MODE=${1:-dry}
BACKUP=$BASE/backups/$(date +%Y%m%d-%H%M%S)-account-recovery-setting

die() { echo "ERROR: $*" >&2; exit 1; }
[ "$(id -u)" -eq 0 ] || die "run as root"
[ -f "$ENVFILE" ] || die "$ENVFILE not found"
cd "$BASE"
case "$MODE" in dry|--apply|--undo) ;; *) die "unknown option $MODE" ;; esac

alive() {
  for _ in $(seq 30); do
    [ "$(curl -s -o /dev/null -w '%{http_code}' "$URL/alive" || true)" = "200" ] && return 0
    sleep 2
  done
  return 1
}
# The resolved compose configuration holds secrets: only ever search it, never print it.
in_effect() { grep -Eq "$NAME: [\"']?false" <<<"$(docker compose config)"; }
save() { mkdir -p "$BACKUP"; chmod 700 "$BACKUP"; cp -a "$ENVFILE" "$BACKUP/vaultwarden.env"; }
restore() {
  echo "CHECK FAILED: $1. Putting the old vaultwarden.env back."
  cat "$BACKUP/vaultwarden.env" > "$ENVFILE"
  docker compose up -d || true
  alive || echo "WARNING: $URL/alive still does not answer. Check: docker compose logs --tail 50"
  exit 1
}

if [ "$MODE" = "--undo" ]; then
  grep -q "^$NAME=false$" "$ENVFILE" || die "nothing to undo: $NAME=false is not in $ENVFILE"
  save
  sed -i "/^$NAME=false$/d" "$ENVFILE"
  docker compose up -d || restore "docker compose up failed"
  alive || restore "/alive did not return 200"
  echo "Removed. New organizations need the Single organization policy again."
  exit 0
fi

grep -q "^[[:space:]]*$NAME=" "$ENVFILE" && die "$NAME is already set in $ENVFILE; nothing changed"
alive || die "$URL/alive does not answer before the change; fix that first"

if [ "$MODE" != "--apply" ]; then
  echo "DRY RUN: would back up $ENVFILE, add $NAME=false and run docker compose up -d."
  echo "Nothing was changed. To do it:  bash $0 --apply"
  exit 0
fi

save
# Make sure the file ends with a newline before adding the line.
[ -z "$(tail -c1 "$ENVFILE")" ] || echo >> "$ENVFILE"
echo "$NAME=false" >> "$ENVFILE"
in_effect || restore "docker compose does not pick the setting up from vaultwarden.env"
docker compose up -d || restore "docker compose up failed"
alive || restore "/alive did not return 200"

echo
echo "Done. Backup: $BACKUP/vaultwarden.env"
echo "Next: Commander > Admin > Vault resets > Turn on everywhere."
