import { scorpDb, EmployerKind, type Prisma } from "@khalandras/db-scorp";
import type { ContractPayload } from "@/lib/contracts/types";
import { normalizeClauseParams } from "@/lib/contracts/clause-registry";
import { applyPayFromGrille } from "@/lib/contracts/enrich-payload";
import { weeklyAmountForDb } from "@/lib/contracts/compensation-policies";

export function payloadFromJson(json: Prisma.JsonValue): ContractPayload {
  return normalizeClauseParams(json as ContractPayload);
}

export async function createDraftContract(input: {
  createdByUserId: string;
  ownerUserId: string;
  employerKind: EmployerKind;
  employerPresetId?: string | null;
  employerOrganizationId?: string | null;
  sectorId: string;
  grade: string;
  payload: ContractPayload;
}) {
  const payAdjusted = applyPayFromGrille(
    normalizeClauseParams(input.payload),
    input.sectorId,
    input.grade,
  );
  return scorpDb.employmentContract.create({
    data: {
      status: "DRAFT",
      employerKind: input.employerKind,
      employerPresetId: input.employerPresetId,
      employerOrganizationId: input.employerOrganizationId,
      ownerUserId: input.ownerUserId,
      createdByUserId: input.createdByUserId,
      sectorId: input.sectorId,
      grade: input.grade,
      employeeDisplayName: payAdjusted.employee.fullName || "Sans nom",
      weeklyAmount: weeklyAmountForDb(payAdjusted.pay),
      trialEnabled: Boolean(payAdjusted.pay.trialEnabled),
      payloadJson: payAdjusted as unknown as Prisma.InputJsonValue,
    },
  });
}

export async function updateDraftContract(
  id: string,
  payload: ContractPayload,
  sectorId: string,
  grade: string,
) {
  const payAdjusted = applyPayFromGrille(normalizeClauseParams(payload), sectorId, grade);
  return scorpDb.employmentContract.update({
    where: { id },
    data: {
      sectorId,
      grade,
      employeeDisplayName: payAdjusted.employee.fullName || "Sans nom",
      weeklyAmount: weeklyAmountForDb(payAdjusted.pay),
      trialEnabled: Boolean(payAdjusted.pay.trialEnabled),
      payloadJson: payAdjusted as unknown as Prisma.InputJsonValue,
    },
  });
}

export async function finalizeContractRecord(
  id: string,
  payload: ContractPayload,
  weeklyAmount: number,
) {
  return scorpDb.employmentContract.update({
    where: { id },
    data: {
      status: "FINAL",
      finalizedAt: new Date(),
      weeklyAmount,
      payloadJson: payload as unknown as Prisma.InputJsonValue,
    },
  });
}

export async function reopenContractRecord(id: string, payload: ContractPayload, userId: string) {
  const history = payload.meta?.reopenHistory ?? [];
  const nextPayload: ContractPayload = {
    ...payload,
    meta: {
      ...payload.meta,
      reopenHistory: [...history, { at: new Date().toISOString(), userId }],
    },
  };
  return scorpDb.employmentContract.update({
    where: { id },
    data: {
      status: "DRAFT",
      finalizedAt: null,
      sheetUpdatedAt: null,
      sheetPageCount: null,
      sheetFullPageCount: null,
      sheetFichePageCount: null,
      sheetRasterStatus: null,
      pdfUpdatedAt: null,
      payloadJson: nextPayload as unknown as Prisma.InputJsonValue,
    },
  });
}