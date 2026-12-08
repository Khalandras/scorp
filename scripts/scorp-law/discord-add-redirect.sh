#!/usr/bin/env bash
# Ajoute les redirects OAuth S·CORP. via applications/@me (même flux que apps/web).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
WEB_ENV="${SCORP_DISCORD_ENV:-$ROOT/apps/web/.env}"
if [[ ! -f "$WEB_ENV" && -f "$ROOT/../khalandras/apps/web/.env" ]]; then
  WEB_ENV="$ROOT/../khalandras/apps/web/.env"
fi

if [[ ! -f "$WEB_ENV" ]]; then
  echo "Manquant: apps/web/.env (monorepo) ou SCORP_DISCORD_ENV" >&2
  exit 1
fi

# shellcheck disable=SC1090
set -a
source "$WEB_ENV"
set +a

if [[ -z "${DISCORD_BOT_TOKEN:-}" ]]; then
  echo "DISCORD_BOT_TOKEN manquant dans apps/web/.env" >&2
  exit 1
fi

WEB_ROOT="$(dirname "$WEB_ENV")"
cd "$WEB_ROOT"
exec npx --yes tsx scripts/discord-sync-oauth-redirects.ts \
  "https://scorp.khalandras.eu/api/auth/callback/discord"