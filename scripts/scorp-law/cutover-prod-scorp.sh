#!/usr/bin/env bash
# Bascule prod : kingston → web-scorp (blue/green, arrêt legacy).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

ENV_FILE="$ROOT/apps/web-scorp/.env"
[[ -f "$ENV_FILE" ]] || bash "$ROOT/scripts/bootstrap-scorp-env.sh" 2>/dev/null || bash "$ROOT/scripts/bootstrap-kingston-env.sh"

set -a
# shellcheck disable=SC1090
source "$ENV_FILE"
set +a
bash "$ROOT/scripts/scorp-law/migrate-db-scorp.sh"

bash "$ROOT/scripts/setup-scorp-systemd.sh" --blue-green-only 2>/dev/null || true
bash "$ROOT/scripts/deploy/product.sh" scorp --skip-tests

if systemctl is-active --quiet khalandras-web-kingston 2>/dev/null; then
  systemctl stop khalandras-web-kingston.service
  systemctl disable khalandras-web-kingston.service 2>/dev/null || true
fi

ACTIVE="$(cat /var/lib/khalandras/scorp-active-port 2>/dev/null || echo '?')"
echo "Port actif: $ACTIVE"
curl -sS -o /dev/null -w "HTTP %{http_code}\n" -H 'Host: scorp.khalandras.eu' "http://127.0.0.1:${ACTIVE}/"