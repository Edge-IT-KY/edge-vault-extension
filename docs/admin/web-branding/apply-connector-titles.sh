#!/usr/bin/env bash
# Takes "Bitwarden" out of the tab titles and logo labels of the web vault's two-step and redirect
# pages (webauthn-connector.html and its siblings) on https://vault.edgeitky.com.
# Run it on the vault VPS as root.
#
#   bash apply-connector-titles.sh            dry run: shows what it would change, changes nothing
#   bash apply-connector-titles.sh --apply    makes the change, checks it, puts everything back if a check fails
#   bash apply-connector-titles.sh --undo     removes only this change
#
# These are static files the other branding rules do not reach. This adds one marked Caddy rewrite that
# only matches them. Vaultwarden itself, its data and its settings are not touched.
set -euo pipefail

BASE=${BASE:-/opt/vaultwarden}
URL=${URL:-https://vault.edgeitky.com}
CADDYFILE=$BASE/Caddyfile
MODE=${1:-dry}
BACKUP=$BASE/backups/$(date +%Y%m%d-%H%M%S)-connector-titles
START='# edge-connector-titles start'
PAGES='webauthn-connector webauthn-fallback-connector webauthn-mobile-connector duo-redirect-connector redirect-connector proxy-cookie-redirect-connector'
STOCK='<title>Bitwarden|alt="(Bitwarden|Vaultwarden)"'

die() { echo "ERROR: $*" >&2; exit 1; }
[ "$(id -u)" -eq 0 ] || die "run as root"
[ -f "$CADDYFILE" ] || die "$CADDYFILE not found"
cd "$BASE"
caddy_do() { docker compose exec -T caddy caddy "$1" --config /etc/caddy/Caddyfile; }
# Write in place: the Caddyfile is a bind mount, so it must keep its inode.
put() { cat "$1" > "$CADDYFILE"; }
without_rule() { sed '/edge-connector-titles start/,/edge-connector-titles end/d' "$CADDYFILE"; }

if [ "$MODE" = "--undo" ]; then
  grep -qF "$START" "$CADDYFILE" || die "nothing to undo: the Caddyfile does not have this rule"
  mkdir -p "$BACKUP"; cp -a "$CADDYFILE" "$BACKUP/Caddyfile"
  TMP=$(mktemp); without_rule > "$TMP"; put "$TMP"; rm -f "$TMP"
  caddy_do validate >/dev/null 2>&1 && caddy_do reload || { put "$BACKUP/Caddyfile"; die "undo failed, nothing changed"; }
  echo "Removed. Those pages have their stock titles again."
  exit 0
fi

[ "$MODE" = "dry" ] || [ "$MODE" = "--apply" ] || die "unknown option $MODE"
grep -qF "$START" "$CADDYFILE" && die "already applied (found '$START' in the Caddyfile)"
# The rule goes just above the first existing rewrite, at the same level.
LINE=$( { grep -nE '^[[:space:]]*(replace[[:space:]]|# edge-[a-z0-9-]+ start)' "$CADDYFILE" || true; } | head -1 | cut -d: -f1)
[ -n "$LINE" ] || die "no existing 'replace' rule in the Caddyfile; send this output to Claude"

titles() {
  for p in $PAGES; do
    printf '  %s: ' "$p"
    { curl -s "$URL/$p.html" || true; } | { grep -oE '<title>[^<]*</title>|alt="[^"]*"' || true; } | tr '\n' ' '
    echo
  done
}
echo "--- Now:"; titles

RULE=$(mktemp)
cat > "$RULE" <<'CADDY'
	# edge-connector-titles start
	@edge_connectors path /webauthn-connector.html /webauthn-fallback-connector.html /webauthn-mobile-connector.html /duo-redirect-connector.html /redirect-connector.html /proxy-cookie-redirect-connector.html
	replace @edge_connectors {
		re `<title>Bitwarden[^<]*</title>` `<title>Edge IT Vault</title>`
		re `alt="(Bitwarden|Vaultwarden)"` `alt="Edge IT Vault"`
	}
	# edge-connector-titles end
CADDY
TMP=$(mktemp)
sed "$((LINE - 1))r $RULE" "$CADDYFILE" > "$TMP"
echo "--- Caddyfile change:"
diff "$CADDYFILE" "$TMP" || true

if [ "$MODE" != "--apply" ]; then
  rm -f "$TMP" "$RULE"
  echo
  echo "DRY RUN: nothing was changed. If the lines above look right, run:  bash $0 --apply"
  exit 0
fi

mkdir -p "$BACKUP"
cp -a "$CADDYFILE" "$BACKUP/Caddyfile"
# The sign-in page must come out exactly as before.
HOME_BEFORE=$(curl -s "$URL/" | md5sum)
put "$TMP"; rm -f "$TMP" "$RULE"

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
[ "$(curl -s "$URL/" | md5sum)" = "$HOME_BEFORE" ] || rollback "the sign-in page changed"
for p in $PAGES; do
  PAGE=$(curl -s "$URL/$p.html" || true)
  grep -qF '</html>' <<<"$PAGE" || rollback "$p.html did not load"
  grep -qE "$STOCK" <<<"$PAGE" && rollback "$p.html still has the stock name"
done

echo "--- After:"; titles
echo
echo "Done. Backup of the old Caddyfile: $BACKUP/Caddyfile"
echo "To remove it:  bash $0 --undo"
