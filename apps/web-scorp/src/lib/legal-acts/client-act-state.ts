import type { ProcedureAct } from "@khalandras/db-scorp";

/** Modèles qu'un client peut remplir lui-même. Publication réservée au cabinet. */
export const CLIENT_SELF_TEMPLATES = [
  "mise_en_demeure_civile",
  "plainte_reclamation_331",
  "declaration_client",
  "chronologie_factuelle",
  "attestation_temoin",
];

export type ClientActStateFields = Pick<ProcedureAct, "paramsJson" | "clientContributeClosedAt" | "status">;
export type ClientActState = "draft" | "submitted" | "published";

/**
 * Marqueur posé par le serveur à la création par un client.
 * Le rang de l'auteur ne suffit pas : il peut changer après coup.
 */
export function isClientOriginAct(act: Pick<ProcedureAct, "paramsJson">): boolean {
  const params = act.paramsJson as Record<string, unknown> | null;
  return params?.clientOrigin === true;
}

/** `clientContributeClosedAt` vaut date de remise au cabinet pour un acte ouvert par un client. */
export function clientActState(act: ClientActStateFields): ClientActState {
  if (act.status === "FINAL") return "published";
  return act.clientContributeClosedAt ? "submitted" : "draft";
}

export function ownsClientAct(
  userId: string,
  act: Pick<ProcedureAct, "paramsJson" | "createdByUserId">,
): boolean {
  return act.createdByUserId === userId && isClientOriginAct(act);
}

export const CLIENT_ACT_STATE_LABELS: Record<ClientActState, string> = {
  draft: "Brouillon",
  submitted: "En attente de validation",
  published: "Validé par le cabinet",
};
