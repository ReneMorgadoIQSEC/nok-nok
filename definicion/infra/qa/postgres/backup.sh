#!/bin/sh
# Respaldo diario de las bases de Nok Nok con pg_dump (formato custom).
# Conserva BACKUP_KEEP_DAYS días. Corre dentro del contenedor pg-backup, sin cron del sistema.
set -eu

respaldar() {
  fecha=$(date +%Y-%m-%d_%H%M)
  for db in noknok clientes_demo; do
    pg_dump -Fc -d "$db" -f "/backups/${db}_${fecha}.dump"
    echo "$(date -Iseconds) respaldo ok: ${db}_${fecha}.dump"
  done
  find /backups -name '*.dump' -mtime +"${BACKUP_KEEP_DAYS:-7}" -delete
}

respaldar
while true; do
  sleep 86400
  respaldar || echo "$(date -Iseconds) ERROR en el respaldo"
done
