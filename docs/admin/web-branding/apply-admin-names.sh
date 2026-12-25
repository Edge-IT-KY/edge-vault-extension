#!/usr/bin/env bash
# Takes "Bitwarden" out of the signed-in screens of https://vault.edgeitky.com: the Invite members
# box and every other message that names it. Run it on the vault VPS as root.
#
#   bash apply-admin-names.sh            dry run: shows what it would change, changes nothing
#   bash apply-admin-names.sh --apply    makes the change, checks it, puts everything back if a check fails
#   bash apply-admin-names.sh --undo     removes only this change (other later Caddyfile edits stay)
#
# Tab titles and the two-step entry name are already handled by the server's @main_js rule. This adds
# one marked block that rewrites the web vault's message files, and updates two existing lines so that
# browsers, which keep those files for a week, fetch them again:
#   - the @main_js line for the message file address, which no longer matched (it expects rjxzf)
#   - the ?v= number on the main script, which gets "-names" added
# Only the web vault's own text is rewritten, never anything people saved. Vaultwarden itself, its
# data and its settings are not touched.
set -euo pipefail

BASE=${BASE:-/opt/vaultwarden}
URL=${URL:-https://vault.edgeitky.com}
CADDYFILE=$BASE/Caddyfile
MODE=${1:-dry}
BACKUP=$BASE/backups/$(date +%Y%m%d-%H%M%S)-admin-names
START='# edge-admin-names start'
# The message file line in @main_js as it is now, and as this script leaves it.
OLD_CACHE='`messages.json?cache=rjxzf` `messages.json?cache=rjxzf-edge1`'
NEW_CACHE='re `(messages\.json\?cache=[0-9a-z]+)` `${1}-edge1`'
# The ?v= number on the main script tag, with and without this script's mark.
SCRIPT_V='(`\$\{1\}\?v=edge[0-9]+)"`'
MARKED_V='(`\$\{1\}\?v=edge[0-9]+)-names"`'
# Separate programs whose names stay, because people have to find them under that name.
KEEP='Bitwarden[ -](Authenticator|Directory Connector|CLI)'

die() { echo "ERROR: $*" >&2; exit 1; }
[ "$(id -u)" -eq 0 ] || die "run as root"
[ -f "$CADDYFILE" ] || die "$CADDYFILE not found"
cd "$BASE"
caddy_do() { docker compose exec -T caddy caddy "$1" --config /etc/caddy/Caddyfile; }
# Write in place: the Caddyfile is a bind mount, so it must keep its inode.
put() { cat "$1" > "$CADDYFILE"; }
# Replaces the one fixed text $1 with $2 in the file $3, keeping the rest of each line.
swap() {
  A=$1 B=$2 awk '{ i = index($0, ENVIRON["A"]); if (i) $0 = substr($0, 1, i - 1) ENVIRON["B"] substr($0, i + length(ENVIRON["A"])); print }' "$3"
}
without_change() {
  local t; t=$(mktemp)
  sed '/edge-admin-names start/,/edge-admin-names end/d' "$CADDYFILE" | sed -E 's#'"$MARKED_V"'#\1"`#' > "$t"
  swap "$NEW_CACHE" "$OLD_CACHE" "$t"
  rm -f "$t"
}
get() { curl -s --compressed "$URL/$1" || true; }

if [ "$MODE" = "--undo" ]; then
  grep -qF "$START" "$CADDYFILE" || die "nothing to undo: the Caddyfile does not have this rule"
  mkdir -p "$BACKUP"; cp -a "$CADDYFILE" "$BACKUP/Caddyfile"
  TMP=$(mktemp); without_change > "$TMP"; put "$TMP"; rm -f "$TMP"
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
grep -qF 'messages.json?cache=' <<<"$JS" || die "the web vault's main script no longer asks for messages.json?cache= (upgraded?); send this output to Claude"
for s in '="Vaultwarden Web";' 'otpauth://totp/Vaultwarden:' '&issuer=Vaultwarden'; do
  grep -qF "$s" <<<"$JS" && die "the main script still has $s, so the @main_js rule is not doing its job; send this output to Claude"
done
[ "$( { grep -cF "$OLD_CACHE" "$CADDYFILE" || true; } )" = "1" ] || die "expected the @main_js message file line once; send this output to Claude"
[ "$( { grep -E 'app/main' "$CADDYFILE" | grep -cE "$SCRIPT_V" || true; } )" = "1" ] || die "expected one ?v=edge number on the main script tag; send this output to Claude"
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
	# edge-admin-names end
CADDY
TMP=$(mktemp); STEP=$(mktemp)
sed "$((LINE - 1))r $RULE" "$CADDYFILE" | sed -E '/app\/main/ s#'"$SCRIPT_V"'#\1-names"`#' > "$STEP"
swap "$OLD_CACHE" "$NEW_CACHE" "$STEP" > "$TMP"
rm -f "$STEP"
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
grep -qE "$MAIN\?v=edge[0-9]+-names\"" <<<"$PAGE" || rollback "the vault page does not ask for the new script address"
[ "$(get "" | sed -E 's/(\?v=edge[0-9]+)-names"/\1"/' | md5sum)" = "$HOME_BEFORE" ] || rollback "the vault page changed in some other way"
JS=$(get "$MAIN")
grep -qE 'messages\.json\?cache=[0-9a-z]+-edge1' <<<"$JS" || rollback "the message file address was not changed"
grep -qF '="Edge IT Vault";' <<<"$JS" || rollback "the tab title rule stopped working"
TEXT=$(get "locales/en/messages.json")
[ "$( { grep -c '"message"' <<<"$TEXT" || true; } )" = "$COUNT_BEFORE" ] || rollback "the message file lost messages"
[ "$(tail -c 2 <<<"$TEXT" | tr -d '[:space:]')" = "}" ] || rollback "the message file is cut short"
LEFT=$(sed -E "s/$KEEP//g" <<<"$TEXT" | { grep -cE '"message": *".*(Bitwarden|Vaultwarden)' || true; })
[ "$LEFT" = "0" ] || rollback "$LEFT messages still have a stock name"

echo "--- After:"
grep -m1 -oE '"message": *"Invite a new user to your organization by[^"]{0,90}' <<<"$TEXT" || true
echo
echo "Done. Backup of the old Caddyfile: $BACKUP/Caddyfile"
echo "To remove it:  bash $0 --undo"
