#!/usr/bin/env bash
# Regen tous les contrats FINAL (même pipeline que le portail).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
APP="$ROOT/apps/web-scorp"
DRY_RUN=false
LIMIT=""
SINCE=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run) DRY_RUN=true; shift ;;
    --limit) LIMIT="${2:?--limit requiert un nombre}"; shift 2 ;;
    --since) SINCE="${2:?--since requiert une date ISO}"; shift 2 ;;
    -h|--help)
      echo "usage: regen-all-final-deliverables.sh [--dry-run] [--limit N] [--since ISO_DATE]"
      exit 0
      ;;
    *) echo "argument inconnu: $1" >&2; exit 1 ;;
  esac
done

export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-/var/lib/khalandras/playwright-browsers}"
export SCORP_LOCAL_STORAGE_ROOT="${SCORP_LOCAL_STORAGE_ROOT:-/var/lib/khalandras/scorp-media}"
if [[ "$PLAYWRIGHT_BROWSERS_PATH" == *cursor-sandbox* ]]; then
  export PLAYWRIGHT_BROWSERS_PATH=/var/lib/khalandras/playwright-browsers
fi
export REGEN_DRY_RUN="$DRY_RUN"
export REGEN_LIMIT="$LIMIT"
export REGEN_SINCE="$SINCE"

cd "$APP"
exec npx tsx --env-file=.env -e "
import { regenAllFinalContracts } from './src/lib/contracts/regen-all-final.ts';
void (async () => {
  const dryRun = process.env.REGEN_DRY_RUN === 'true';
  const limitRaw = process.env.REGEN_LIMIT?.trim();
  const limit = limitRaw ? Number(limitRaw) : undefined;
  const sinceRaw = process.env.REGEN_SINCE?.trim();
  const updatedAfter = sinceRaw ? new Date(sinceRaw) : undefined;
  const r = await regenAllFinalContracts({
    dryRun,
    limit: Number.isFinite(limit) ? limit : undefined,
    updatedAfter: updatedAfter && !Number.isNaN(updatedAfter.getTime()) ? updatedAfter : undefined,
  });
  console.log(JSON.stringify(r, null, 2));
  process.exit(r.failed > 0 ? 1 : 0);
})();
"