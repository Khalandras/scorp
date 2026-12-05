import { NextResponse } from "next/server";
import { getContractsApiUser } from "@/lib/contracts/api-auth";
import { canWriteContract } from "@/lib/contracts/access";
import { finalizeContractRecord, payloadFromJson } from "@/lib/contracts/contract-db";
import { applySignatureFontsToPayload } from "@/lib/contracts/signature-fonts";
import { regenerateContractSheet } from "@/lib/contracts/regenerate-sheet";
import { weeklyAmountForDb } from "@/lib/contracts/compensation-policies";
import { syncParticipationClausesInPayload } from "@/lib/contracts/normalize-contract-clauses";
import { validateContractPayload } from "@/lib/contracts/validate";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_request: Request, ctx: Ctx) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;
  const contract = await scorpDb.employmentContract.findUnique({ where: { id } });
  if (!contract || !(await canWriteContract(user, contract))) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const payload = syncParticipationClausesInPayload(payloadFromJson(contract.payloadJson));
  const errors = validateContractPayload(payload, {
    mode: "final",
    actorRole: user.siteRole,
    employerKind: contract.employerKind,
    sectorId: contract.sectorId,
    grade: contract.grade,
  });
  if (errors.length) {
    return NextResponse.json({ error: "validation", details: errors }, { status: 400 });
  }

  const finalPayload = applySignatureFontsToPayload(id, payload);
  await finalizeContractRecord(id, finalPayload, weeklyAmountForDb(finalPayload.pay));
  const updated = await scorpDb.employmentContract.findUniqueOrThrow({ where: { id } });
  const sheet = await regenerateContractSheet(updated);
  return NextResponse.json({
    ok: true,
    finalized: true,
    sheet,
    rasterWarning: !sheet.ok ? "Images ou PDF non générés. Relancez « Mettre à jour l'image »." : undefined,
  });
}