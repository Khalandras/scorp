#!/usr/bin/env bash
# Contenu scorp-law à jour (git) sans rebuild Next.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

CONTENT_ROOT="${SCORP_CONTRACTS_CONTENT_ROOT:-$ROOT/content/scorp-law/contracts}"
if [[ ! -f "$CONTENT_ROOT/grille.json" ]]; then
  echo "ERREUR: grille.json introuvable sous $CONTENT_ROOT" >&2
  exit 1
fi

echo "Deploy mode: content_only"
echo "Content root: $CONTENT_ROOT"

HOST="${SCORP_SMOKE_HOST:-scorp.khalandras.eu}"
PORT="${KHALANDRAS_SCORP_SMOKE_PORT:-3007}"
if curl -fsS -o /dev/null -H "Host: $HOST" "http://127.0.0.1:${PORT}/api/live-deploy/version"; then
  echo "Smoke live-deploy OK"
else
  echo "WARN: live-deploy injoignable (port $PORT)" >&2
fi

if [[ "${SCORP_CONTENT_FORCE_RESTART:-}" == "1" ]]; then
  echo "Restart systemd scorp (SCORP_CONTENT_FORCE_RESTART=1)"
  systemctl restart khalandras-web-scorp.service 2>/dev/null || \
    systemctl restart khalandras-web-scorp-b.service 2>/dev/null || true
fi

echo "Contenu scorp pris en compte sans rebuild."