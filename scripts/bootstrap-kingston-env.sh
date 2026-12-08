#!/usr/bin/env bash
# Crée apps/web-scorp/.env depuis apps/web/.env (sans afficher les secrets).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WEB_ENV="$ROOT/apps/web/.env"
OUT="$ROOT/apps/web-scorp/.env"

if [[ ! -f "$WEB_ENV" ]]; then
  echo "Manquant: $WEB_ENV" >&2
  exit 1
fi

get_var() {
  local key="$1"
  grep -m1 "^${key}=" "$WEB_ENV" 2>/dev/null | cut -d= -f2- || true
}

DISCORD_CLIENT_ID="$(get_var DISCORD_CLIENT_ID)"
DISCORD_CLIENT_SECRET="$(get_var DISCORD_CLIENT_SECRET)"
CEO_DISCORD_IDS="$(get_var KHALANDRAS_CEO_DISCORD_IDS)"
if [[ -z "$CEO_DISCORD_IDS" ]]; then
  CEO_DISCORD_IDS="$(get_var CEO_DISCORD_IDS)"
fi
PARTNER_DISCORD_IDS="$(get_var PARTNER_DISCORD_IDS)"

if [[ -z "$DISCORD_CLIENT_ID" || -z "$DISCORD_CLIENT_SECRET" ]]; then
  echo "DISCORD_* manquant dans apps/web/.env" >&2
  exit 1
fi

if [[ -f "$OUT" ]]; then
  AUTH_SECRET="$(grep -m1 '^AUTH_SECRET=' "$OUT" 2>/dev/null | cut -d= -f2- || true)"
fi
if [[ -z "$AUTH_SECRET" ]]; then
  AUTH_SECRET="$(openssl rand -base64 32)"
fi

if [[ ! -f "$OUT" ]]; then
  LEDGER_GATE_SECRET="$(openssl rand -hex 24)"
else
  LEDGER_GATE_SECRET="$(grep -m1 '^LEDGER_GATE_SECRET=' "$OUT" 2>/dev/null | cut -d= -f2- || openssl rand -hex 24)"
fi

umask 077
cat >"$OUT" <<EOF
SCORP_DATABASE_URL=postgresql://khalandras:khalandras_dev@127.0.0.1:5432/scorp
KINGSTON_DATABASE_URL=postgresql://khalandras:khalandras_dev@127.0.0.1:5432/scorp
AUTH_SECRET=${AUTH_SECRET}
DISCORD_CLIENT_ID=${DISCORD_CLIENT_ID}
DISCORD_CLIENT_SECRET=${DISCORD_CLIENT_SECRET}
CEO_DISCORD_IDS=${CEO_DISCORD_IDS}
PARTNER_DISCORD_IDS=${PARTNER_DISCORD_IDS}
LEDGER_GATE_SECRET=${LEDGER_GATE_SECRET}
PUBLIC_SITE_URL=https://scorp.khalandras.eu
# Redirect Discord OAuth enregistré sur seocorp (API Discord ne PATCH plus les URIs).
AUTH_URL=https://seocorp.khalandras.eu
AUTH_COOKIE_DOMAIN=.khalandras.eu
AUTH_TRUST_HOST=true
EOF

chmod 600 "$OUT"
echo "Écrit $OUT"