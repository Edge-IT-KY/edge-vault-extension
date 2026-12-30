#!/usr/bin/env bash
# Adds the Edge IT Vault version of the Send verification-code email (new in Vaultwarden 1.38.0), which otherwise
# says "Vaultwarden". Copies the two template files next to this script into data/templates/email and restarts the
# vault. Run it on the vault VPS as root.
#
#   bash apply-sends-otp-email.sh            dry run: says what it would do, changes nothing
#   bash apply-sends-otp-email.sh --apply    makes the change, checks it, takes it out again if a check fails
#   bash apply-sends-otp-email.sh --undo     removes the two files
#
# Restarting the vault takes a few seconds. No passwords or tokens are printed.
set -euo pipefail

BASE=${BASE:-/opt/vaultwarden}
URL=${URL:-https://vault.edgeitky.com}
SRC=$(cd "$(dirname "$0")" && pwd)
DEST=$BASE/data/templates/email
FILES=(sends_otp.hbs sends_otp.html.hbs)
MODE=${1:-dry}

die() { echo "ERROR: $*" >&2; exit 1; }
[ "$(id -u)" -eq 0 ] || die "run as root"
case "$MODE" in dry|--apply|--undo) ;; *) die "unknown option $MODE" ;; esac
[ -f "$DEST/email_header.hbs" ] || die "$DEST/email_header.hbs not found: the branded templates are not where expected"
cd "$BASE"

alive() {
  for _ in $(seq 30); do
    [ "$(curl -s -o /dev/null -w '%{http_code}' "$URL/alive" || true)" = "200" ] && return 0
    sleep 2
  done
  return 1
}
restart() { docker compose restart vaultwarden && sleep 3 && alive; }
remove() { for f in "${FILES[@]}"; do rm -f "$DEST/$f"; done; }

if [ "$MODE" = "--undo" ]; then
  for f in "${FILES[@]}"; do
    [ ! -f "$DEST/$f" ] || cmp -s "$SRC/$f" "$DEST/$f" || die "$DEST/$f differs from the copy here; not removing it"
  done
  remove
  restart || die "the vault did not come back. Check: docker compose logs --tail 50 vaultwarden"
  echo "Removed. The stock email is back."
  exit 0
fi

for f in "${FILES[@]}"; do
  [ -f "$SRC/$f" ] || die "$f is not next to this script"
  [ ! -e "$DEST/$f" ] || die "$DEST/$f already exists; nothing changed"
done
alive || die "$URL/alive does not answer before the change; fix that first"

if [ "$MODE" != "--apply" ]; then
  echo "DRY RUN: would copy ${FILES[*]} to $DEST and restart the vaultwarden service."
  echo "Nothing was changed. To do it:  bash $0 --apply"
  exit 0
fi

for f in "${FILES[@]}"; do install -m 644 "$SRC/$f" "$DEST/$f"; done
if ! restart; then
  echo "CHECK FAILED: the vault did not come back. Removing the two files."
  remove
  restart || echo "WARNING: $URL/alive still does not answer. Check: docker compose logs --tail 50 vaultwarden"
  exit 1
fi
echo "Done."
