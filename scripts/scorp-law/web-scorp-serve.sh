#!/usr/bin/env bash
# Point d'entrée systemd (exec node, pas nohup).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
APP="$ROOT/apps/web-scorp"
ENV_FILE="$APP/.env"
RELEASE_ROOT="${KHALANDRAS_RELEASE_ROOT:-}"
if [[ -n "$RELEASE_ROOT" && -f "$RELEASE_ROOT/standalone/apps/web-scorp/server.js" ]]; then
  SERVER="$RELEASE_ROOT/standalone/apps/web-scorp/server.js"
  WORK="$RELEASE_ROOT/standalone/apps/web-scorp"
else
  SERVER="$APP/.next/standalone/apps/web-scorp/server.js"
  WORK="$APP"
fi

if [[ ! -f "$ENV_FILE" ]]; then
  bash "$ROOT/scripts/bootstrap-scorp-env.sh" 2>/dev/null || bash "$ROOT/scripts/bootstrap-kingston-env.sh" || true
fi

if [[ ! -f "$SERVER" ]]; then
  echo "Build manquant: lancez next build dans apps/web-scorp" >&2
  exit 1
fi

if [[ "$WORK" == "$APP" ]]; then
  cd "$APP"
  node scripts/prepare-standalone.mjs
else
  cd "$WORK"
fi

set -a
# shellcheck disable=SC1090
source "$ENV_FILE"
set +a

export SCORP_DATABASE_URL="${SCORP_DATABASE_URL:-${KINGSTON_DATABASE_URL:-postgresql://khalandras:khalandras_dev@127.0.0.1:5432/scorp}}"
export PORT="${KHALANDRAS_LISTEN_PORT:-3007}"
export HOSTNAME=127.0.0.1
export NODE_ENV=production
export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-/var/lib/khalandras/playwright-browsers}"
export SCORP_LOCAL_STORAGE_ROOT="${SCORP_LOCAL_STORAGE_ROOT:-/var/lib/khalandras/scorp-media}"
export SCORP_CONTRACTS_CONTENT_ROOT="${SCORP_CONTRACTS_CONTENT_ROOT:-$ROOT/content/scorp-law/contracts}"
mkdir -p "$PLAYWRIGHT_BROWSERS_PATH" "$SCORP_LOCAL_STORAGE_ROOT"

_auth_base="${AUTH_URL:-${PUBLIC_SITE_URL:-}}"
_auth_base="${_auth_base%/}"
if [[ -n "$_auth_base" ]]; then
  export AUTH_URL="$_auth_base"
  export NEXTAUTH_URL="$_auth_base"
fi

if [[ -n "${AUTH_SECRET:-}" ]]; then
  export NEXTAUTH_SECRET="${NEXTAUTH_SECRET:-$AUTH_SECRET}"
fi

exec /usr/bin/node "$SERVER"