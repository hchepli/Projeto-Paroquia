#!/bin/sh
# Uso: restore.sh daily/arquivo.dump
# Por padrão restaura no Postgres de teste (postgres-restore).
# No banco em uso, só com TARGET_HOST=postgres e CONFIRMAR=sim.
set -eu
file="/backups/${1:?informe o arquivo, ex.: daily/paroquia_....dump}"
target="${TARGET_HOST:-postgres-restore}"
[ -f "$file" ] || { echo "arquivo não encontrado: $file"; exit 1; }
if [ "$target" != "postgres-restore" ] && [ "${CONFIRMAR:-}" != "sim" ]; then
  echo "recusado: restaurar em '$target' apaga os dados atuais (use CONFIRMAR=sim)"
  exit 1
fi
pg_restore --host="$target" --dbname="$PGDATABASE" \
  --clean --if-exists --no-owner --exit-on-error --single-transaction "$file"
echo "restauração ok em $target"