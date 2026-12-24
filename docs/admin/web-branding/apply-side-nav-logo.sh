#!/usr/bin/env bash
# Keeps the white Edge IT logo readable on the signed-in side menus of https://vault.edgeitky.com
# (it sits on a pale menu in the light-theme Admin Console, and is tiny when a menu is closed).
# Run it on the vault VPS as root, with edge-side-nav.css in the same folder as this script.
#
#   bash apply-side-nav-logo.sh            dry run: shows what it would change, changes nothing
#   bash apply-side-nav-logo.sh --apply    makes the change, checks it, puts everything back if a check fails
#   bash apply-side-nav-logo.sh --undo     removes only this change (other later Caddyfile edits stay)
#
# One stylesheet served by Caddy from the branding folder, and one <link> tag beside the existing
# script tags. Caddy reloads; Vaultwarden is not restarted and its data and settings are not touched.
# No passwords or tokens are read or written.
set -euo pipefail

BASE=${BASE:-/opt/vaultwarden}
URL=${URL:-https://vault.edgeitky.com}
CADDYFILE=$BASE/Caddyfile
BRAND=$BASE/branding
MODE=${1:-dry}
BACKUP=$BASE/backups/$(date +%Y%m%d-%H%M%S)-side-nav-logo
CSS_NAME=edge-side-nav.css
CSS_MD5=d6ef5fa04ec1519ea8277d6b905b304c
SRC=$(cd "$(dirname "$0")" && pwd)/$CSS_NAME
# Our tag goes just before the extension-popup script tag. It needs no quotes, so it fits any quoting.
TAG='<script src=[^<>]*edge-extension-branding\.js[^<>]*></script>'
OURS='<link rel=stylesheet href=/edge-branding/edge-side-nav\.css>'

die() { echo "ERROR: $*" >&2; exit 1; }
[ "$(id -u)" -eq 0 ] || die "run as root"
[ -f "$CADDYFILE" ] || die "$CADDYFILE not found"
[ -d "$BRAND" ] || die "$BRAND not found"
cd "$BASE"
caddy_do() { docker compose exec -T caddy caddy "$1" --config /etc/caddy/Caddyfile; }
# Write in place: the Caddyfile is a bind mount, so it must keep its inode.
put() { cat "$1" > "$CADDYFILE"; }

if [ "$MODE" = "--undo" ]; then
  grep -qE "$OURS" "$CADDYFILE" || die "nothing to undo: the Caddyfile does not load $CSS_NAME"
  mkdir -p "$BACKUP"; cp -a "$CADDYFILE" "$BACKUP/Caddyfile"
  TMP=$(mktemp); sed -E "s#$OURS##g" "$CADDYFILE" > "$TMP"; put "$TMP"; rm -f "$TMP"
  caddy_do validate >/dev/null 2>&1 && caddy_do reload || { put "$BACKUP/Caddyfile"; die "undo failed, nothing changed"; }
  echo "Removed. The side menus look as before (the .css file can stay; nothing loads it)."
  exit 0
fi

[ "$MODE" = "dry" ] || [ "$MODE" = "--apply" ] || die "unknown option $MODE"
[ -f "$SRC" ] || die "$SRC not found"
[ "$(md5sum < "$SRC" | cut -d' ' -f1)" = "$CSS_MD5" ] || die "$CSS_NAME does not match this script (damaged in transfer?)"
grep -qF "$CSS_NAME" "$CADDYFILE" && die "already applied (the Caddyfile mentions $CSS_NAME)"
COUNT=$( { grep -oE "$TAG" "$CADDYFILE" || true; } | wc -l)
[ "$COUNT" -eq 1 ] || die "expected the extension-popup script tag once in the Caddyfile, found $COUNT; send this output to Claude"
[ "$(curl -s -o /dev/null -w '%{http_code}' "$URL/edge-branding/edge-it-emblem-white.svg" || true)" = "200" ] ||
  die "the Edge IT emblem is not served at /edge-branding/edge-it-emblem-white.svg; send this output to Claude"

TMP=$(mktemp)
sed -E "s#$TAG#<link rel=stylesheet href=/edge-branding/$CSS_NAME>&#" "$CADDYFILE" > "$TMP"
echo "--- Caddyfile change:"
diff "$CADDYFILE" "$TMP" || true
echo "--- Stylesheet goes to $BRAND/$CSS_NAME"

if [ "$MODE" != "--apply" ]; then
  rm -f "$TMP"
  echo
  echo "DRY RUN: nothing was changed. If the lines above look right, run:  bash $0 --apply"
  exit 0
fi

mkdir -p "$BACKUP"
cp -a "$CADDYFILE" "$BACKUP/Caddyfile"
cp "$SRC" "$BRAND/$CSS_NAME"
chmod 644 "$BRAND/$CSS_NAME"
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

[ "$(curl -s -o /dev/null -w '%{http_code}' "$URL/alive" || true)" = "200" ] || rollback "/alive did not return 200"
PAGE=$(curl -s "$URL/" || true)
for f in edge-help-link.js edge-extension-branding.js "$CSS_NAME"; do
  grep -qF "$f" <<<"$PAGE" || rollback "the vault page does not load $f"
done
[ "$( { grep -o '</head>' <<<"$PAGE" || true; } | wc -l)" -eq 1 ] || rollback "page does not have exactly one </head>"
[ "$(curl -s "$URL/edge-branding/$CSS_NAME" | md5sum | cut -d' ' -f1)" = "$CSS_MD5" ] || rollback "served stylesheet differs from the file"

echo
echo "Done. Backup of the old Caddyfile: $BACKUP/Caddyfile"
echo "To remove it:  bash $0 --undo"
