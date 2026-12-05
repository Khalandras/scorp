import { defaultParticipationClauseId } from "@/lib/contracts/compensation-policies";
import { resolveCompensationModel } from "@/lib/contracts/enrich-payload";
import type { ContractPayload } from "@/lib/contracts/types";

function isParticipationClauseId(id: string): boolean {
  return id.startsWith("participation_");
}

/** Aligne clauses[] et participationClauseId sur le modèle de rémunération. */
export function syncParticipationClausesInPayload(payload: ContractPayload): ContractPayload {
  const model = resolveCompensationModel(payload);
  const sectorId = payload.sector?.sectorId ?? "";
  const withoutParticipation = (payload.clauses ?? []).filter((id) => !isParticipationClauseId(id));

  if (model === "FIXED") {
    return {
      ...payload,
      clauses: withoutParticipation,
      pay: {
        ...payload.pay,
        participationClauseId: undefined,
      },
    };
  }

  const clauseId =
    payload.pay.participationClauseId && isParticipationClauseId(payload.pay.participationClauseId)
      ? payload.pay.participationClauseId
      : defaultParticipationClauseId(sectorId);

  const set = new Set(withoutParticipation);
  set.add(clauseId);

  return {
    ...payload,
    clauses: [...set],
    pay: {
      ...payload.pay,
      participationClauseId: clauseId,
    },
  };
}