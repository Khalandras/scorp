import { NextResponse } from "next/server";
import { getContractsApiUser } from "@/lib/contracts/api-auth";
import { canDeleteContract, canReadContract, canWriteContract } from "@/lib/contracts/access";
import { deleteEmploymentContractRecord } from "@/lib/contracts/contract-delete";
import { payloadFromJson, updateDraftContract } from "@/lib/contracts/contract-db";
import { validateContractPayload } from "@/lib/contracts/validate";
import { scorpDb } from "@khalandras/db-scorp";
import type { ContractPayload } from "@/lib/contracts/types";
import { lookupSectorGrade } from "@/lib/contracts/grille";
import { applyPayFromGrille } from "@/lib/contracts/enrich-payload";
import { syncParticipationClausesInPayload } from "@/lib/contracts/normalize-contract-clauses";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;
  const contract = await scorpDb.employmentContract.findUnique({ where: { id } });
  if (!contract || !(await canReadContract(user, contract))) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json({
    contract: {
      ...contract,
      payload: payloadFromJson(contract.payloadJson),
    },
  });
}

export async function PATCH(request: Request, ctx: Ctx) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;
  const contract = await scorpDb.employmentContract.findUnique({ where: { id } });
  if (!contract || !(await canWriteContract(user, contract))) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const body = (await request.json()) as { payload: ContractPayload; sectorId?: string; grade?: string };
  const sectorId = body.sectorId ?? contract.sectorId;
  const grade = body.grade ?? body.payload.contract.grade ?? contract.grade;
  let payload = syncParticipationClausesInPayload(applyPayFromGrille(body.payload, sectorId, grade));
  const row = lookupSectorGrade(sectorId, grade);
  if (row && payload.sector) {
    payload = {
      ...payload,
      sector: {
        ...payload.sector,
        packId: row.sector.packId,
        labelFr: row.sector.labelFr,
        sectorId,
      },
      meta: {
        ...payload.meta,
        labelPackId: row.sector.labelPackId,
      },
    };
  }

  const errors = validateContractPayload(payload, {
    mode: "draft",
    actorRole: user.siteRole,
    employerKind: contract.employerKind,
    sectorId,
    grade,
  });
  if (errors.length) {
    return NextResponse.json({ error: "validation", details: errors }, { status: 400 });
  }

  const updated = await updateDraftContract(id, payload, sectorId, grade);
  return NextResponse.json({ id: updated.id });
}

export async function DELETE(request: Request, ctx: Ctx) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  const { id } = await ctx.params;
  const contract = await scorpDb.employmentContract.findUnique({ where: { id } });
  if (!contract || !(await canDeleteContract(user, contract))) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  let body: { confirm?: string } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const expected = (contract.employeeDisplayName || id.slice(-6)).trim();
  if (body.confirm?.trim() !== expected) {
    return NextResponse.json({ error: "confirm_mismatch", expected }, { status: 400 });
  }

  await deleteEmploymentContractRecord(contract.id, contract);
  return NextResponse.json({ ok: true });
}