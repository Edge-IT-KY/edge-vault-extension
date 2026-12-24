#!/usr/bin/env bash
# Takes the "Vaultwarden (unofficial Bitwarden server)" footer off the "Page not found" page of
# https://vault.edgeitky.com. Run it on the vault VPS as root.
#
#   bash apply-404-footer.sh            dry run: shows what it would change, changes nothing
#   bash apply-404-footer.sh --apply    makes the change, checks it, puts everything back if a check fails
#   bash apply-404-footer.sh --undo     removes only this change
#
# Caddy already adds branding/edge-pages.css to the 404 page. This adds one marked rule to the end of
# that file, so there is no Caddyfile change, no reload and no restart.
set -euo pipefail

BASE=${BASE:-/opt/vaultwarden}
URL=${URL:-https://vault.edgeitky.com}
CSS=$BASE/branding/edge-pages.css
MODE=${1:-dry}
BACKUP=$BASE/backups/$(date +%Y%m%d-%H%M%S)-404-footer
START='/* edge-404-footer start */'
END='/* edge-404-footer end */'
RULE='body > .container.footer { display: none !important; }'

die() { echo "ERROR: $*" >&2; exit 1; }
[ "$(id -u)" -eq 0 ] || die "run as root"
[ -f "$CSS" ] || die "$CSS not found"
# Write in place so the file keeps its inode, owner and mode.
put() { cat "$1" > "$CSS"; }
without_rule() { sed '/edge-404-footer start/,/edge-404-footer end/d' "$CSS"; }

if [ "$MODE" = "--undo" ]; then
  grep -qF "$START" "$CSS" || die "nothing to undo: $CSS does not have this rule"
  TMP=$(mktemp); without_rule > "$TMP"; put "$TMP"; rm -f "$TMP"
  echo "Removed. The 404 footer is back to stock."
  exit 0
fi

[ "$MODE" = "dry" ] || [ "$MODE" = "--apply" ] || die "unknown option $MODE"
grep -qF "$START" "$CSS" && die "already applied (found '$START' in $CSS)"

PAGE=$(curl -s "$URL/edge-test-no-such-page" || true)
grep -qE 'class="container footer[ "]' <<<"$PAGE" || die "the live 404 page has no stock footer; send this output to Claude"
HREF=$( { grep -oE "/[^\"' <>]*edge-pages\.css[^\"' <>]*" <<<"$PAGE" || true; } | head -1)
[ -n "$HREF" ] || die "the live 404 page does not load edge-pages.css; send this output to Claude"

echo "--- The 404 page loads $HREF. Would add to the end of $CSS:"
printf '%s\n%s\n%s\n' "$START" "$RULE" "$END"

if [ "$MODE" != "--apply" ]; then
  echo
  echo "DRY RUN: nothing was changed. If the lines above look right, run:  bash $0 --apply"
  exit 0
fi

mkdir -p "$BACKUP"
cp -a "$CSS" "$BACKUP/edge-pages.css"
[ -z "$(tail -c1 "$CSS")" ] || echo >> "$CSS"
printf '%s\n%s\n%s\n' "$START" "$RULE" "$END" >> "$CSS"

rollback() {
  echo "CHECK FAILED: $1. Putting the old file back."
  put "$BACKUP/edge-pages.css"
  exit 1
}
grep -qF "$RULE" <<<"$(curl -s "$URL$HREF" || true)" || rollback "the served edge-pages.css does not have the new rule"
[ "$(curl -s -o /dev/null -w '%{http_code}' "$URL/alive" || true)" = "200" ] || rollback "/alive did not return 200"

echo
echo "Done. Backup: $BACKUP/edge-pages.css"
echo "Check $URL/edge-test-no-such-page with Ctrl+F5. To remove it:  bash $0 --undo"
