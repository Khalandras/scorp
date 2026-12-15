/**
 * Remplace cabinetLegalName obsolète (Sinclair Corporation) dans les mandats en base.
 * Usage: cd apps/web-scorp && npx tsx --env-file=.env ../../scripts/scorp-law/fix-engagement-cabinet-legal-name.ts
 * Puis regénérer les livrables FINAL si besoin (regen-all-final-deliverables.sh).
 */
import { scorpDb } from "../../packages/db-scorp/src/index.ts";

const REPLACEMENT = "S·CORP.";
const LEGACY = new Set(["Sinclair Corporation", "Sinclair Corp.", "Sinclair Corp"]);

function patchParams(raw: unknown): { next: Record<string, unknown>; changed: boolean } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { next: {}, changed: false };
  }
  const obj = { ...(raw as Record<string, unknown>) };
  const current = String(obj.cabinetLegalName ?? "").trim();
  if (!LEGACY.has(current)) return { next: obj, changed: false };
  obj.cabinetLegalName = REPLACEMENT;
  return { next: obj, changed: true };
}

async function main() {
  const rows = await scorpDb.clientEngagement.findMany({
    select: { id: true, title: true, paramsJson: true },
  });
  let updated = 0;
  for (const row of rows) {
    const { next, changed } = patchParams(row.paramsJson);
    if (!changed) continue;
    await scorpDb.clientEngagement.update({
      where: { id: row.id },
      data: { paramsJson: next },
    });
    updated += 1;
    console.log(`OK ${row.id} · ${row.title}`);
  }
  console.log(`Engagements mis à jour: ${updated}/${rows.length}`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });