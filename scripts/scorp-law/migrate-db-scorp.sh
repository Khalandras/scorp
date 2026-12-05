#!/usr/bin/env bash
# prisma migrate deploy sur packages/db-scorp (SCORP_DATABASE_URL).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ENV_FILE="$ROOT/apps/web-scorp/.env"

if [[ ! -f "$ENV_FILE" ]]; then
  bash "$ROOT/scripts/bootstrap-scorp-env.sh" 2>/dev/null || true
fi
[[ -f "$ENV_FILE" ]] || { echo "migrate-db-scorp: .env scorp manquant" >&2; exit 1; }

set -a
# shellcheck disable=SC1090
source "$ENV_FILE"
set +a
if [[ -z "${SCORP_DATABASE_URL:-}" ]]; then
  echo "migrate-db-scorp: SCORP_DATABASE_URL vide" >&2
  exit 1
fi

echo "migrate-db-scorp: deploy migrations…"
(cd "$ROOT/packages/db-scorp" && npx prisma migrate deploy)
echo "migrate-db-scorp: OK"