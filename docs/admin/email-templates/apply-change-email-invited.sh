#!/usr/bin/env bash
# Names "Edge IT Vault" in the "Your Email Change" email sent to an address that already has an invite. The HTML part
# is a recoloured override that lives only on the server, so this changes that one sentence in place (keeping a copy).
# The plain-text part has no override yet, so change_email_invited.hbs next to this script is copied in. Restarts the
# vault. Run it on the vault VPS as root.
#
#   bash apply-change-email-invited.sh            dry run: says what it would do, changes nothing
#   bash apply-change-email-invited.sh --apply    makes the change, checks it, takes it out again if a check fails
#   bash apply-change-email-invited.sh --undo     puts the old HTML back and removes the text file
#
# Restarting the vault takes a few seconds. No passwords or tokens are printed.
set -euo pipefail

BASE=${BASE:-/opt/vaultwarden}
URL=${URL:-https://vault.edgeitky.com}
SRC=$(cd "$(dirname "$0")" && pwd)
DEST=$BASE/data/templates/email
HTML=$DEST/change_email_invited.html.hbs
TEXT=$DEST/change_email_invited.hbs
MODE=${1:-dry}

die() { echo "ERROR: $*" >&2; exit 1; }
[ "$(id -u)" -eq 0 ] || die "run as root"
case "$MODE" in dry|--apply|--undo) ;; *) die "unknown option $MODE" ;; esac
[ -f "$HTML" ] || die "$HTML not found: the branded template is not where expected"
[ -f "$SRC/change_email_invited.hbs" ] || die "change_email_invited.hbs is not next to this script"
cd "$BASE"

alive() {
  for _ in $(seq 30); do
    [ "$(curl -s -o /dev/null -w '%{http_code}' "$URL/alive" || true)" = "200" ] && return 0
    sleep 2
  done
  return 1
}
restart() { docker compose restart vaultwarden && sleep 3 && alive; }
renamed() { sed 's/invited to join Vaultwarden/invited to join Edge IT Vault/g' "$1"; }

if [ "$MODE" = "--undo" ]; then
  old=$(ls -1d "$BASE"/backups/*-change-email-invited 2>/dev/null | tail -1)
  [ -n "$old" ] || die "no backup found under $BASE/backups"
  cmp -s <(renamed "$old/change_email_invited.html.hbs") "$HTML" || die "$HTML changed since it was applied; not touching it"
  [ ! -f "$TEXT" ] || cmp -s "$SRC/change_email_invited.hbs" "$TEXT" || die "$TEXT differs from the copy here; not removing it"
  cat "$old/change_email_invited.html.hbs" > "$HTML"
  rm -f "$TEXT"
  restart || die "the vault did not come back. Check: docker compose logs --tail 50 vaultwarden"
  echo "Undone. The HTML from $old is back."
  exit 0
fi

grep -q 'invited to join Vaultwarden' "$HTML" || die "$HTML does not have the expected sentence; nothing changed"
! renamed "$HTML" | grep -q 'Vaultwarden' || die "$HTML says Vaultwarden somewhere else too; nothing changed"
[ ! -e "$TEXT" ] || die "$TEXT already exists; nothing changed"
alive || die "$URL/alive does not answer before the change; fix that first"

if [ "$MODE" != "--apply" ]; then
  echo "DRY RUN: would rename the sentence in $HTML, add $TEXT and restart the vaultwarden service."
  echo "Nothing was changed. To do it:  bash $0 --apply"
  exit 0
fi

backup=$BASE/backups/$(date +%Y%m%d-%H%M%S)-change-email-invited
mkdir -p "$backup"
cp -p "$HTML" "$backup/"
new=$(mktemp)
renamed "$HTML" > "$new"
cat "$new" > "$HTML"   # writes into the same file, so its owner and mode stay
rm -f "$new"
install -m 644 "$SRC/change_email_invited.hbs" "$TEXT"
if ! restart; then
  echo "CHECK FAILED: the vault did not come back. Putting the old HTML back."
  cat "$backup/change_email_invited.html.hbs" > "$HTML"
  rm -f "$TEXT"
  restart || echo "WARNING: $URL/alive still does not answer. Check: docker compose logs --tail 50 vaultwarden"
  exit 1
fi
echo "Done. Backup: $backup"
