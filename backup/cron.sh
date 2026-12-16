#!/bin/sh
# Agenda o backup diário e mantém o crond em primeiro plano.
set -eu
echo "${BACKUP_CRON:-0 2 * * *} /bin/sh /scripts/backup.sh >/proc/1/fd/1 2>&1" > /etc/crontabs/root
exec crond -f -l 8