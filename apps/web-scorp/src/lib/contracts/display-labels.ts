import { COMPENSATION_POLICY_LABELS } from "@/lib/contracts/compensation-policy-labels";
import { lookupSector } from "@/lib/contracts/grille";

const LEGAL_FORM_LABELS: Record<string, string> = {
  LTD: "LTD (société)",
  SOLE_PROP: "Entreprise individuelle",
  FRANCHISE: "Franchise",
  SUBSIDIARY: "Filiale",
};

export function sectorLabelFr(sectorId: string): string {
  const row = lookupSector(sectorId);
  return row?.labelFr ?? sectorId;
}

export function compensationPolicyLabelFr(code: string): string {
  return COMPENSATION_POLICY_LABELS[code] ?? code;
}

export function legalFormLabelFr(code: string): string {
  return LEGAL_FORM_LABELS[code] ?? code;
}