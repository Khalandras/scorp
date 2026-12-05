#!/usr/bin/env bash
# Regen livrables d'un contrat FINAL (même pipeline que le portail).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
APP="$ROOT/apps/web-scorp"
CONTRACT_ID="${1:?usage: regen-contract-deliverables.sh <contractId>}"

export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-/var/lib/khalandras/playwright-browsers}"
export SCORP_LOCAL_STORAGE_ROOT="${SCORP_LOCAL_STORAGE_ROOT:-/var/lib/khalandras/scorp-media}"
if [[ "$PLAYWRIGHT_BROWSERS_PATH" == *cursor-sandbox* ]]; then
  export PLAYWRIGHT_BROWSERS_PATH=/var/lib/khalandras/playwright-browsers
fi
export CONTRACT_ID

cd "$APP"
exec npx tsx --env-file=.env -e "
import { scorpDb } from '@khalandras/db-scorp';
import { regenerateContractDeliverables } from './src/lib/contracts/regenerate-deliverables.ts';
void (async () => {
  const id = process.env.CONTRACT_ID!;
  const c = await scorpDb.employmentContract.findUnique({ where: { id } });
  if (!c) { console.error('contrat introuvable'); process.exit(1); }
  if (c.status !== 'FINAL') { console.error('contrat non FINAL'); process.exit(1); }
  const r = await regenerateContractDeliverables(c);
  console.log(JSON.stringify(r, null, 2));
  process.exit(r.ok ? 0 : 1);
})();
"