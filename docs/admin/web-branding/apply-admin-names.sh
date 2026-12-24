#!/usr/bin/env bash
# Takes "Bitwarden" and "Vaultwarden" out of the signed-in screens of https://vault.edgeitky.com:
# the Invite members box and every other message that names them, the browser tab titles, and the
# name an authenticator app shows for a new two-step entry. Run it on the vault VPS as root.
#
#   bash apply-admin-names.sh            dry run: shows what it would change, changes nothing
#   bash apply-admin-names.sh --apply    makes the change, checks it, puts everything back if a check fails
#   bash apply-admin-names.sh --undo     removes only this change (other later Caddyfile edits stay)
#
# It adds one marked block of Caddy rewrites for the web vault's message files, its main script and
# the page that loads them. Only the web vault's own text is rewritten, never anything people saved.
# Vaultwarden itself, its data and its settings are not touched.
set -euo pipefail

BASE=${BASE:-/opt/vaultwarden}
URL=${URL:-https://vault.edgeitky.com}
CADDYFILE=$BASE/Caddyfile
MODE=${1:-dry}
BACKUP=$BASE/backups/$(date +%Y%m%d-%H%M%S)-admin-names
START='# edge-admin-names start'
# Separate programs whose names stay, because people have to find them under that name.
KEEP='Bitwarden[ -](Authenticator|Directory Connector|CLI)'

die() { echo "ERROR: $*" >&2; exit 1; }
[ "$(id -u)" -eq 0 ] || die "run as root"
[ -f "$CADDYFILE" ] || die "$CADDYFILE not found"
cd "$BASE"
caddy_do() { docker compose exec -T caddy caddy "$1" --config /etc/caddy/Caddyfile; }
# Write in place: the Caddyfile is a bind mount, so it must keep its inode.
put() { cat "$1" > "$CADDYFILE"; }
without_rule() { sed '/edge-admin-names start/,/edge-admin-names end/d' "$CADDYFILE"; }
get() { curl -s --compressed "$URL/$1" || true; }

if [ "$MODE" = "--undo" ]; then
  grep -qF "$START" "$CADDYFILE" || die "nothing to undo: the Caddyfile does not have this rule"
  mkdir -p "$BACKUP"; cp -a "$CADDYFILE" "$BACKUP/Caddyfile"
  TMP=$(mktemp); without_rule > "$TMP"; put "$TMP"; rm -f "$TMP"
  caddy_do validate >/dev/null 2>&1 && caddy_do reload || { put "$BACKUP/Caddyfile"; die "undo failed, nothing changed"; }
  echo "Removed. The signed-in screens have their stock names again."
  exit 0
fi

[ "$MODE" = "dry" ] || [ "$MODE" = "--apply" ] || die "unknown option $MODE"
grep -qF "$START" "$CADDYFILE" && die "already applied (found '$START' in the Caddyfile)"
# The block goes above the first existing rewrite, or above an earlier marked block so it never
# lands inside one.
LINE=$( { grep -nE '^[[:space:]]*(replace[[:space:]]|# edge-[a-z0-9-]+ start)' "$CADDYFILE" || true; } | head -1 | cut -d: -f1)
[ -n "$LINE" ] || die "no existing 'replace' rule in the Caddyfile; send this output to Claude"

# What the live files hold now.
MAIN=$( { get "" | grep -oE 'app/main\.[0-9a-f]+\.js' || true; } | head -1)
[ -n "$MAIN" ] || die "the vault page does not load app/main.<hash>.js; send this output to Claude"
JS=$(get "$MAIN")
for s in '="Vaultwarden Web";' 'messages.json?cache=' 'otpauth://totp/Vaultwarden:' '&issuer=Vaultwarden'; do
  grep -qF "$s" <<<"$JS" || die "the web vault's main script no longer has $s (upgraded?); send this output to Claude"
done
names() { get locales/en/messages.json | { grep -oE '"message": *".*(Bitwarden|Vaultwarden)' || true; } | wc -l; }
echo "--- Now: $(names) English messages name Bitwarden or Vaultwarden, for example:"
get locales/en/messages.json | { grep -m1 -oE '"message": *"Invite a new user to your organization by[^"]{0,90}' || true; }

RULE=$(mktemp)
cat > "$RULE" <<'CADDY'
	# edge-admin-names start
	@edge_names_text path /locales/*/messages.json
	request_header @edge_names_text -Accept-Encoding
	replace @edge_names_text {
		re `\bBitwarden([ -](Authenticator|Directory Connector|CLI))` `EDGEKEEP$1`
		re `\bBitwarden` `Edge IT Vault`
		`\nBitwarden` `\nEdge IT Vault`
		`EDGEKEEP` `Bitwarden`
	}
	# English only: "a Bitwarden account" must not end up as "a Edge IT Vault account".
	@edge_names_english path /locales/en*/messages.json
	replace @edge_names_english {
		` a Edge IT Vault` ` an Edge IT Vault`
	}
	@edge_names_app path /app/main.*.js
	request_header @edge_names_app -Accept-Encoding
	replace @edge_names_app {
		`="Vaultwarden Web";` `="Edge IT Vault";`
		`otpauth://totp/Vaultwarden:` `otpauth://totp/Edge%20IT%20Vault:`
		`&issuer=Vaultwarden` `&issuer=Edge%20IT%20Vault`
		`messages.json?cache=` `messages.json?edge=1&cache=`
	}
	# Browsers keep those files for a week, so the page asks for them under a new address.
	@edge_names_page path / /index.html
	request_header @edge_names_page -Accept-Encoding
	replace @edge_names_page {
		re `(src="app/main\.[0-9a-f]+\.js)"` `$1?edge=1"`
	}
	# edge-admin-names end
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
HOME_BEFORE=$(get "" | md5sum)
COUNT_BEFORE=$( { get locales/en/messages.json | grep -c '"message"' || true; } )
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
PAGE=$(get "")
grep -qF "$MAIN?edge=1\"" <<<"$PAGE" || rollback "the vault page does not ask for the new script address"
[ "$(get "" | sed 's/?edge=1"/"/' | md5sum)" = "$HOME_BEFORE" ] || rollback "the vault page changed in some other way"
JS=$(get "$MAIN?edge=1")
grep -qF '="Edge IT Vault";' <<<"$JS" || rollback "the tab title was not changed"
grep -qF 'messages.json?edge=1&cache=' <<<"$JS" || rollback "the message file address was not changed"
grep -qF 'totp/Vaultwarden' <<<"$JS" && rollback "the two-step entry still has the stock name"
TEXT=$(get "locales/en/messages.json?edge=1")
[ "$( { grep -c '"message"' <<<"$TEXT" || true; } )" = "$COUNT_BEFORE" ] || rollback "the message file lost messages"
[ "$(tail -c 2 <<<"$TEXT" | tr -d '[:space:]')" = "}" ] || rollback "the message file is cut short"
LEFT=$(sed -E "s/$KEEP//g" <<<"$TEXT" | { grep -cE '"message": *".*(Bitwarden|Vaultwarden)' || true; })
[ "$LEFT" = "0" ] || rollback "$LEFT messages still have a stock name"

echo "--- After:"
grep -m1 -oE '"message": *"Invite a new user to your organization by[^"]{0,90}' <<<"$TEXT" || true
echo
echo "Done. Backup of the old Caddyfile: $BACKUP/Caddyfile"
echo "To remove it:  bash $0 --undo"
