#!/bin/sh
# pg_dump (formato custom) com retenção: 7 diários, 4 semanais, 3 mensais.
set -eu
umask 077
mkdir -p /backups/daily /backups/weekly /backups/monthly

name="paroquia_$(date +%Y-%m-%d_%H%M%S).dump"
final="/backups/daily/$name"
trap 'rm -f "$final.partial"' EXIT

pg_dump --format=custom --file="$final.partial"
pg_restore --list "$final.partial" >/dev/null
mv "$final.partial" "$final"

[ "$(date +%u)" = "7" ] && cp "$final" "/backups/weekly/$name"
[ "$(date +%d)" = "01" ] && cp "$final" "/backups/monthly/$name"

prune() {
  find "$1" -name '*.dump' | sort -r | tail -n +"$(($2 + 1))" | xargs -r rm -f
}
prune /backups/daily 7
prune /backups/weekly 4
prune /backups/monthly 3

echo "backup ok: $name ($(du -h "$final" | cut -f1))"