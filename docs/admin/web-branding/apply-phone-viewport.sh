#!/usr/bin/env bash
# Fits the signed-out screens of https://vault.edgeitky.com to phones (they are laid out 1010px wide
# today, so the text is tiny). Run it on the vault VPS as root, with edge-phone-viewport.js in the same
# folder as this script.
#
#   bash apply-phone-viewport.sh            dry run: shows what it would change, changes nothing
#   bash apply-phone-viewport.sh --apply    makes the change, checks it, puts everything back if a check fails
#   bash apply-phone-viewport.sh --undo     removes only this change (other later Caddyfile edits stay)
#
# Same method as the help link and the extension popup: one script file served by Caddy from the
# branding folder, and one more <script> tag beside the existing ones. Vaultwarden itself, its data
# and its settings are not touched. No passwords or tokens are read or written.
set -euo pipefail

BASE=${BASE:-/opt/vaultwarden}
URL=${URL:-https://vault.edgeitky.com}
CADDYFILE=$BASE/Caddyfile
BRAND=$BASE/branding
MODE=${1:-dry}
BACKUP=$BASE/backups/$(date +%Y%m%d-%H%M%S)-phone-viewport
JS_NAME=edge-phone-viewport.js
JS_MD5=ee8faac2426a0b07a0f116fa88b64799
SRC=$(cd "$(dirname "$0")" && pwd)/$JS_NAME
# The extension-popup script tag (quoting and all) is copied to make ours.
TAG='(<script src=[^<>]*)edge-extension-branding\.js([^<>]*></script>)'
OURS='<script src=[^<>]*edge-phone-viewport\.js[^<>]*></script>'

die() { echo "ERROR: $*" >&2; exit 1; }
[ "$(id -u)" -eq 0 ] || die "run as root"
[ -f "$CADDYFILE" ] || die "$CADDYFILE not found"
[ -d "$BRAND" ] || die "$BRAND not found"
cd "$BASE"
caddy_do() { docker compose exec -T caddy caddy "$1" --config /etc/caddy/Caddyfile; }
# Write in place: the Caddyfile is a bind mount, so it must keep its inode.
put() { cat "$1" > "$CADDYFILE"; }

if [ "$MODE" = "--undo" ]; then
  grep -qE "$OURS" "$CADDYFILE" || die "nothing to undo: the Caddyfile does not load $JS_NAME"
  mkdir -p "$BACKUP"; cp -a "$CADDYFILE" "$BACKUP/Caddyfile"
  TMP=$(mktemp); sed -E "s#$OURS##g" "$CADDYFILE" > "$TMP"; put "$TMP"; rm -f "$TMP"
  caddy_do validate >/dev/null 2>&1 && caddy_do reload || { put "$BACKUP/Caddyfile"; die "undo failed, nothing changed"; }
  echo "Removed. Phones get the stock 1010px layout again (the .js file can stay; nothing loads it)."
  exit 0
fi

[ "$MODE" = "dry" ] || [ "$MODE" = "--apply" ] || die "unknown option $MODE"
[ -f "$SRC" ] || die "$SRC not found"
[ "$(md5sum < "$SRC" | cut -d' ' -f1)" = "$JS_MD5" ] || die "$JS_NAME does not match this script (damaged in transfer?)"
grep -qF "$JS_NAME" "$CADDYFILE" && die "already applied (the Caddyfile mentions $JS_NAME)"
COUNT=$( { grep -oE "$TAG" "$CADDYFILE" || true; } | wc -l)
[ "$COUNT" -eq 1 ] || die "expected the extension-popup script tag once in the Caddyfile, found $COUNT; send this output to Claude"

TMP=$(mktemp)
sed -E "s#$TAG#&\1$JS_NAME\2#" "$CADDYFILE" > "$TMP"
echo "--- Caddyfile change:"
diff "$CADDYFILE" "$TMP" || true
echo "--- Script goes to $BRAND/$JS_NAME"

if [ "$MODE" != "--apply" ]; then
  rm -f "$TMP"
  echo
  echo "DRY RUN: nothing was changed. If the lines above look right, run:  bash $0 --apply"
  exit 0
fi

mkdir -p "$BACKUP"
cp -a "$CADDYFILE" "$BACKUP/Caddyfile"
cp "$SRC" "$BRAND/$JS_NAME"
chmod 644 "$BRAND/$JS_NAME"
put "$TMP"; rm -f "$TMP"

rollback() {
  echo "CHECK FAILED: $1. Putting the old Caddyfile back."
  put "$BACKUP/Caddyfile"
  caddy_do reload || true
  exit 1
}
caddy_do validate >/dev/null 2>&1 || rollback "Caddy rejected the new Caddyfile"
caddy_do reload || rollback "Caddy reload failed"
sleep 2

code() { curl -s -o /dev/null -w '%{http_code}' "$1" || true; }
[ "$(code "$URL/alive")" = "200" ] || rollback "/alive did not return 200"
PAGE=$(curl -s "$URL/" || true)
for js in edge-help-link.js edge-extension-branding.js "$JS_NAME"; do
  grep -qF "$js" <<<"$PAGE" || rollback "the vault page does not load $js"
done
[ "$( { grep -o '</head>' <<<"$PAGE" || true; } | wc -l)" -eq 1 ] || rollback "page does not have exactly one </head>"
[ "$(curl -s "$URL/edge-branding/$JS_NAME" | md5sum | cut -d' ' -f1)" = "$JS_MD5" ] || rollback "served script differs from the file"

echo
echo "Done. Backup of the old Caddyfile: $BACKUP/Caddyfile"
echo "To remove it:  bash $0 --undo"
