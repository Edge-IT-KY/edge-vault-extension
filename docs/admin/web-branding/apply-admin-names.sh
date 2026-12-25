#!/usr/bin/env bash
# Takes "Bitwarden" out of the signed-in screens of https://vault.edgeitky.com: the Invite members
# box and every other message that names it. Run it on the vault VPS as root.
#
#   bash apply-admin-names.sh            dry run: builds the files aside, shows the change, changes nothing
#   bash apply-admin-names.sh --apply    makes the change, checks it, puts everything back if a check fails
#   bash apply-admin-names.sh --undo     removes only this change (other later Caddyfile edits stay)
#
# It works from the files as the site serves them now, so Edge IT wording added by earlier rules (the
# setup-extension page) is kept. Running --apply over an older version of this change replaces it.
#
# The web vault's message files are rewritten ONCE, compressed, and saved in the branding folder, where
# Caddy hands them out as they are. Nothing is rewritten while people wait. A marked block serves them,
# and two existing lines are updated so that browsers, which keep these files for a week, fetch them:
#   - the @main_js line for the message file address, which no longer matched (it expects rjxzf)
#   - the ?v= number on the main script, which gets "-$VER" added
# The block only answers for this web vault build. After a Vaultwarden upgrade the new build's own
# files are served again (with the stock names) until this script is undone and applied again.
# Vaultwarden itself, its data and its settings are not touched.
set -euo pipefail
export LC_ALL=C

BASE=${BASE:-/opt/vaultwarden}
URL=${URL:-https://vault.edgeitky.com}
CADDYFILE=$BASE/Caddyfile
BRAND=$BASE/branding
# Change VER whenever the rewritten files change: browsers keep them for a week.
VER=names3
OUT=$BRAND/admin-$VER
MODE=${1:-dry}
BACKUP=$BASE/backups/$(date +%Y%m%d-%H%M%S)-admin-names
START='# edge-admin-names start'
# The message file line in @main_js as it is now.
OLD_CACHE='`messages.json?cache=rjxzf` `messages.json?cache=rjxzf-edge1`'
# The ?v= number on the main script tag, with and without this script's mark (any version).
SCRIPT_V='(`\$\{1\}\?v=edge[0-9]+)"`'
MARKED_V='(`\$\{1\}\?v=edge[0-9]+)-names[0-9]+"`'
# Separate programs whose names stay, because people have to find them under that name.
KEEP='Bitwarden[ -](Authenticator|Directory Connector|CLI)'

die() { echo "ERROR: $*" >&2; exit 1; }
[ "$(id -u)" -eq 0 ] || die "run as root"
[ -f "$CADDYFILE" ] || die "$CADDYFILE not found"
[ -d "$BRAND" ] || die "$BRAND not found"
cd "$BASE"
WORK=$(mktemp -d); trap 'rm -rf "$WORK"' EXIT
caddy_do() { docker compose exec -T caddy caddy "$1" --config /etc/caddy/Caddyfile; }
# Write in place: the Caddyfile is a bind mount, so it must keep its inode.
put() { cat "$1" > "$CADDYFILE"; }
# Replaces the one fixed text $1 with $2 in the file $3, keeping the rest of each line.
swap() {
  A=$1 B=$2 awk '{ i = index($0, ENVIRON["A"]); if (i) $0 = substr($0, 1, i - 1) ENVIRON["B"] substr($0, i + length(ENVIRON["A"])); print }' "$3"
}
get() { curl -s --compressed "$URL/$1" || true; }
# Writes the Caddyfile without this change (any version of it) to $1. Later edits stay.
without_change() {
  local ours
  # The message file line this script wrote, read back from the Caddyfile.
  ours=$( { grep -oE '`messages\.json\?cache=[0-9a-z]+` `messages\.json\?cache=[0-9a-z]+-names[0-9]+`' "$CADDYFILE" || true; } | head -1)
  sed '/edge-admin-names start/,/edge-admin-names end/d' "$CADDYFILE" | sed -E 's#'"$MARKED_V"'#\1"`#' > "$WORK/step"
  if [ -n "$ours" ]; then swap "$ours" "$OLD_CACHE" "$WORK/step" > "$1"; else cp "$WORK/step" "$1"; fi
}

if [ "$MODE" = "--undo" ]; then
  grep -qF "$START" "$CADDYFILE" || die "nothing to undo: the Caddyfile does not have this rule"
  mkdir -p "$BACKUP"; cp -a "$CADDYFILE" "$BACKUP/Caddyfile"
  without_change "$WORK/new"
  put "$WORK/new"
  caddy_do validate >/dev/null 2>&1 && caddy_do reload || { put "$BACKUP/Caddyfile"; die "undo failed, nothing changed"; }
  echo "Removed. The signed-in screens have their stock names again."
  exit 0
fi

[ "$MODE" = "dry" ] || [ "$MODE" = "--apply" ] || die "unknown option $MODE"
grep -qF "query cache=" "$CADDYFILE" && grep -qE "query cache=[0-9a-z]+-$VER\$" "$CADDYFILE" && die "already applied ($VER)"
# Everything below is worked out from the Caddyfile without an earlier version of this change.
ORIG=$WORK/orig
without_change "$ORIG"
# The block goes above the first existing rewrite, or above an earlier marked block so it never
# lands inside one.
LINE=$( { grep -nE '^[[:space:]]*(replace[[:space:]]|# edge-[a-z0-9-]+ start)' "$ORIG" || true; } | head -1 | cut -d: -f1)
[ -n "$LINE" ] || die "no existing 'replace' rule in the Caddyfile; send this output to Claude"
[ "$( { grep -cF "$OLD_CACHE" "$ORIG" || true; } )" = "1" ] || die "expected the @main_js message file line once; send this output to Claude"
[ "$( { grep -E 'app/main' "$ORIG" | grep -cE "$SCRIPT_V" || true; } )" = "1" ] || die "expected one ?v=edge number on the main script tag; send this output to Claude"

# Where the Caddy container sees the branding folder.
CID=$(docker compose ps -q caddy)
[ -n "$CID" ] || die "the caddy container is not running"
MOUNTS=$(docker inspect -f '{{range .Mounts}}{{.Source}} {{.Destination}}{{println}}{{end}}' "$CID")
INSIDE=$(awk -v s="$(readlink -f "$BRAND")" -v t="$BRAND" '$1 == s || $1 == t { print $2; exit }' <<<"$MOUNTS")
[ -n "$INSIDE" ] || die "the caddy container does not mount $BRAND; send this output to Claude"
INSIDE=${INSIDE%/}/admin-$VER

# The build the page runs, and the address it asks the message files under.
MAIN=$( { get "" | grep -oE 'app/main\.[0-9a-f]+\.js' || true; } | head -1)
[ -n "$MAIN" ] || die "the vault page does not load app/main.<hash>.js; send this output to Claude"
HASH=$( { get "$MAIN" | grep -oE 'messages\.json\?cache=[0-9a-z]+' || true; } | head -1 | cut -d= -f2)
[ -n "$HASH" ] || die "the web vault's main script no longer asks for messages.json?cache= (upgraded?); send this output to Claude"

# Build the rewritten files aside. The copy from the container only lists the languages: the text is
# taken from the site, which already carries the Edge IT wording of earlier rules.
docker compose cp vaultwarden:/web-vault/locales/. "$WORK/stock" >/dev/null 2>&1 || die "could not copy the message files out of the vaultwarden container"
# Only "a Bitwarden account / feature" is English that needs "an". Hungarian "a" becomes "az".
RENAME='s/have a Bitwarden/have an Edge IT Vault/g; s/name of a Bitwarden/name of an Edge IT Vault/g; s/is a Bitwarden feature/is an Edge IT Vault feature/g
s/\bBitwarden([ -](Authenticator|Directory Connector|CLI))/EDGEKEEP\1/g
s/\bBitwarden/Edge IT Vault/g; s/(\\[nt])Bitwarden/\1Edge IT Vault/g
s/EDGEKEEP/Bitwarden/g'
COUNT=0
for f in "$WORK"/stock/*/messages.json; do
  l=$(basename "$(dirname "$f")")
  new=$WORK/built/locales/$l/messages.json
  mkdir -p "$(dirname "$new")"
  now=$WORK/now.json
  get "locales/$l/messages.json" > "$now"
  [ "$(grep -c '"message"' "$now")" = "$(grep -c '"message"' "$f")" ] || die "$l: the site does not serve the whole file"
  HU=; [ "$l" != hu ] || HU='s/\b([Aa]) Bitwarden/\1z Bitwarden/g'
  sed -E "$HU" "$now" | sed -E "$RENAME" > "$new"
  [ "$(grep -c '"message"' "$new")" = "$(grep -c '"message"' "$f")" ] || die "$l: messages were lost"
  [ "$(tail -c 2 "$new" | tr -d '[:space:]')" = "}" ] || die "$l: the file is cut short"
  [ "$( { sed -E "s/$KEEP//g" "$new" | grep -cE '"message": *".*(Bitwarden|Vaultwarden)' || true; } )" = "0" ] || die "$l: some messages still have a stock name"
  gzip -9 -n -k "$new"
  COUNT=$((COUNT + 1))
done
chmod -R u=rwX,go=rX "$WORK/built"
EN=$WORK/built/locales/en/messages.json
echo "--- Built $COUNT message files. English: $(wc -c < "$EN") bytes, $(wc -c < "$EN.gz") compressed, for example:"
grep -m1 -oE '"message": *"Invite a new user to your organization by.{0,170}' "$EN" || true

cat > "$WORK/rule" <<CADDY
	# edge-admin-names start
	@edge_names_files {
		path /locales/*/messages.json
		query cache=$HASH-$VER
		file {
			root $INSIDE
		}
	}
	handle @edge_names_files {
		root * $INSIDE
		header Content-Type application/json
		header Cache-Control "public, immutable, max-age=604800"
		header X-Content-Type-Options nosniff
		file_server {
			precompressed gzip
		}
	}
	# edge-admin-names end
CADDY
NEW_CACHE="\`messages.json?cache=$HASH\` \`messages.json?cache=$HASH-$VER\`"
sed "$((LINE - 1))r $WORK/rule" "$ORIG" | sed -E '/app\/main/ s#'"$SCRIPT_V"'#\1-'"$VER"'"`#' > "$WORK/step"
swap "$OLD_CACHE" "$NEW_CACHE" "$WORK/step" > "$WORK/new"
echo "--- Caddyfile change:"
diff "$CADDYFILE" "$WORK/new" || true
echo "--- Files go to $OUT"

if [ "$MODE" != "--apply" ]; then
  echo
  echo "DRY RUN: nothing was changed. If the lines above look right, run:  bash $0 --apply"
  exit 0
fi

mkdir -p "$BACKUP" "$OUT"
cp -a "$CADDYFILE" "$BACKUP/Caddyfile"
cp -a "$WORK/built/." "$OUT/"
unmarked() { sed -E 's/(\?v=edge[0-9]+)-names[0-9]+"/\1"/'; }
HOME_BEFORE=$(get "" | unmarked | md5sum)
put "$WORK/new"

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
grep -qE "$MAIN\?v=edge[0-9]+-$VER\"" <<<"$PAGE" || rollback "the vault page does not ask for the new script address"
[ "$(get "" | unmarked | md5sum)" = "$HOME_BEFORE" ] || rollback "the vault page changed in some other way"
JS=$(get "$MAIN")
grep -qF "messages.json?cache=$HASH-$VER" <<<"$JS" || rollback "the message file address was not changed"
grep -qF '="Edge IT Vault";' <<<"$JS" || rollback "the tab title rule stopped working"
# Every language is served exactly as built, compressed and quickly.
for f in "$OUT"/locales/*/messages.json; do
  l=$(basename "$(dirname "$f")")
  get "locales/$l/messages.json?cache=$HASH-$VER" | cmp -s - "$f" || rollback "$l is not served as built"
done
SEEN=$(curl -s -o /dev/null -H 'Accept-Encoding: gzip' -w '%{size_download} %{time_total}' "$URL/locales/en/messages.json?cache=$HASH-$VER" || true)
read -r SIZE TIME <<<"$SEEN"
echo "--- English message file as a browser gets it: $SIZE bytes in $TIME seconds"
[ "$SIZE" -lt 250000 ] || rollback "the message file is not compressed"
awk -v t="$TIME" 'BEGIN { exit !(t < 2) }' || rollback "the message file took $TIME seconds"

echo
echo "Done. Backup of the old Caddyfile: $BACKUP/Caddyfile"
echo "To remove it:  bash $0 --undo"
