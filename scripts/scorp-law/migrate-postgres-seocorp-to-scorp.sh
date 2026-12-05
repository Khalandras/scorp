#!/usr/bin/env bash
# Renomme la base Postgres seocorp → scorp (même instance).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ENV_FILE="${SCORP_ENV_FILE:-$ROOT/apps/web-scorp/.env}"

psql_admin() {
  if command -v sudo >/dev/null && sudo -u postgres psql -tAc "SELECT 1" >/dev/null 2>&1; then
    sudo -u postgres psql "$@"
    return
  fi
  if command -v psql >/dev/null && psql -tAc "SELECT 1" >/dev/null 2>&1; then
    psql "$@"
    return
  fi
  local pg_c="${SCORP_POSTGRES_CONTAINER:-khalandras-postgres-1}"
  if docker ps --format '{{.Names}}' | grep -qx "$pg_c"; then
    docker exec "$pg_c" psql -U khalandras -d khalandras "$@"
    return
  fi
  echo "migrate-postgres: psql ou conteneur $pg_c introuvable" >&2
  exit 1
}

db_url_database() {
  local url="$1"
  python3 - <<'PY' "$url"
import sys
from urllib.parse import urlparse
u = urlparse(sys.argv[1])
path = (u.path or "").lstrip("/")
print(path.split("?", 1)[0] or "")
PY
}

if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

DB_URL="${SCORP_DATABASE_URL:-}"
if [[ -z "$DB_URL" && -f "$ENV_FILE" ]]; then
  DB_URL="$(grep -m1 '^SEO_DATABASE_URL=' "$ENV_FILE" 2>/dev/null | cut -d= -f2- || true)"
fi
if [[ -z "$DB_URL" ]]; then
  echo "migrate-postgres: SCORP_DATABASE_URL absent" >&2
  exit 1
fi

CURRENT_DB="$(db_url_database "$DB_URL")"
if [[ "$CURRENT_DB" == "scorp" ]]; then
  echo "migrate-postgres: déjà sur base scorp, rien à faire"
  exit 0
fi

if [[ "$CURRENT_DB" != "seocorp" ]]; then
  echo "migrate-postgres: base inattendue ($CURRENT_DB), attendu seocorp" >&2
  exit 1
fi

if [[ "${SCORP_MIGRATE_CONFIRM:-}" != "1" ]]; then
  echo "migrate-postgres: arrêtez web-scorp, puis SCORP_MIGRATE_CONFIRM=1 $0" >&2
  exit 1
fi

# Prisma peut créer une base vide si l’URL pointe vers scorp avant le rename.
if psql_admin -tAc "SELECT 1 FROM pg_database WHERE datname = 'scorp'" | grep -q 1 \
  && ! psql_admin -tAc "SELECT 1 FROM pg_database WHERE datname = 'seocorp'" | grep -q 1; then
  echo "migrate-postgres: base scorp déjà en place"
  exit 0
fi
if psql_admin -tAc "SELECT 1 FROM pg_database WHERE datname = 'scorp'" | grep -q 1; then
  echo "migrate-postgres: suppression base scorp vide (doublon avec seocorp)"
  psql_admin -v ON_ERROR_STOP=1 -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'scorp' AND pid <> pg_backend_pid();"
  psql_admin -v ON_ERROR_STOP=1 -c "DROP DATABASE scorp;"
fi

psql_admin -v ON_ERROR_STOP=1 -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'seocorp' AND pid <> pg_backend_pid();"
psql_admin -v ON_ERROR_STOP=1 -c "ALTER DATABASE seocorp RENAME TO scorp;"

NEW_URL="${DB_URL/seocorp/scorp}"
if [[ -f "$ENV_FILE" ]] && grep -q '^SCORP_DATABASE_URL=' "$ENV_FILE"; then
  sed -i "s|^SCORP_DATABASE_URL=.*|SCORP_DATABASE_URL=$NEW_URL|" "$ENV_FILE"
  echo "migrate-postgres: SCORP_DATABASE_URL mis à jour dans $ENV_FILE"
else
  echo "migrate-postgres: mettre à jour apps/web-scorp/.env :"
  echo "SCORP_DATABASE_URL=$NEW_URL"
fi
echo "migrate-postgres: OK"