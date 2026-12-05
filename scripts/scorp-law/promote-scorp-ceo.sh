#!/usr/bin/env bash
# Promeut un ou plusieurs comptes Scorp au rôle CEO (Discord IDs, séparés par des virgules).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ENV_FILE="$ROOT/apps/web-scorp/.env"
DISCORD_IDS="${1:-}"

if [[ -z "$DISCORD_IDS" && -f "$ENV_FILE" ]]; then
  # shellcheck disable=SC1090
  set -a
  source "$ENV_FILE"
  set +a
  DISCORD_IDS="${CEO_DISCORD_IDS:-}"
fi

if [[ -z "$DISCORD_IDS" ]]; then
  echo "Usage: $0 <discord_id>[,discord_id...]" >&2
  echo "Ou définir CEO_DISCORD_IDS dans apps/web-scorp/.env" >&2
  exit 1
fi

export SCORP_DATABASE_URL="${SCORP_DATABASE_URL:-postgresql://khalandras:khalandras_dev@127.0.0.1:5432/scorp}"
if [[ -f "$ENV_FILE" ]]; then
  _host="$(grep -m1 '^SCORP_DATABASE_URL_HOST=' "$ENV_FILE" 2>/dev/null | cut -d= -f2- || true)"
  [[ -n "$_host" ]] && export SCORP_DATABASE_URL="$_host"
fi

IFS=',' read -ra IDS <<< "$DISCORD_IDS"
for raw in "${IDS[@]}"; do
  id="$(echo "$raw" | tr -d '[:space:]')"
  [[ -z "$id" ]] && continue
  DISCORD_ID="$id" node <<'NODE'
const { PrismaClient, SiteRole } = require("./packages/db-scorp/generated/client");
const db = new PrismaClient();
const discordId = process.env.DISCORD_ID;
db.user
  .update({
    where: { discordId },
    data: {
      siteRole: SiteRole.CEO,
      isCeo: true,
      khandralasModerator: true,
      ledgerAccess: true,
      showOnVitrine: true,
    },
  })
  .then((u) => {
    console.log("CEO:", u.id, discordId);
  })
  .catch((e) => {
    console.error("Échec pour", discordId, e.message);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
NODE
done
