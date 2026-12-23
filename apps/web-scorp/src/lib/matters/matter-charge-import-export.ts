import type { WorkspaceLine } from "@/components/portal/sentence/sentence-workspace-types";
import { listMatterCharges } from "@/lib/matters/matter-charges";
import { MatterChargeProsecutionStatus } from "@khalandras/db-scorp";

type ChargeRow = Awaited<ReturnType<typeof listMatterCharges>>[number];

export function chargesToWorkspaceLines(charges: ChargeRow[], chargeIds?: string[]): WorkspaceLine[] {
  let rows = charges.filter((c) => c.prosecutionStatus !== MatterChargeProsecutionStatus.DROPPED);
  if (chargeIds?.length) {
    const set = new Set(chargeIds);
    rows = rows.filter((c) => set.has(c.id));
  }
  return rows.map((c) => ({
    clientLineId: c.id,
    infractionId: c.infractionId,
    article: c.infractionCode ?? "",
    label: c.label,
    category: c.category ?? "",
    qty: c.qty,
    aggravantIds: [],
    attempt: false,
    complicity: false,
    lawyerPresent: false,
    selectedTier: "nominal",
  }));
}

export async function workspaceLinesFromMatterCharges(matterId: string, chargeIds?: string[]) {
  const charges = await listMatterCharges(matterId);
  return chargesToWorkspaceLines(charges, chargeIds);
}