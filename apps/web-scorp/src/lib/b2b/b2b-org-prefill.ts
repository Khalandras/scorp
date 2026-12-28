import { formatSaIbanDisplay, normalizeSaIban } from "@/lib/banking/sa-iban";
import { lookupSector } from "@/lib/contracts/grille";
import type { B2bParams } from "@/lib/contracts/b2b/b2b-params-base";
import { defaultLineType } from "@/lib/b2b/b2b-line-types";
import type { B2bOfferingDirection, B2bOfferingLineType } from "@/lib/b2b/b2b-line-types";

export type B2bOrgPrefillSource = {
  legalName: string;
  displayName: string;
  representativeName: string;
  defaultSectorId?: string;
  ibanPro?: string | null;
};

function resolvePartyIban(
  fromParams: unknown,
  fromOrg: string | null | undefined,
): string {
  const explicit = normalizeSaIban(typeof fromParams === "string" ? fromParams : "");
  if (explicit) return explicit;
  return normalizeSaIban(fromOrg) ?? "";
}

export function applyOrgsToB2bParams(
  partyA: B2bOrgPrefillSource,
  partyB: B2bOrgPrefillSource,
  sectorId: string,
  params: Record<string, unknown>,
): Record<string, unknown> {
  const sector = lookupSector(sectorId);
  const titleA = String(params.partyARepresentativeTitle ?? "").trim() || "Représentant habilité";
  const titleB = String(params.partyBRepresentativeTitle ?? "").trim() || "Représentant habilité";
  return {
    ...params,
    partyALegalName: partyA.legalName,
    partyARepresentativeName: partyA.representativeName,
    partyARepresentativeTitle: titleA,
    partyBLegalName: partyB.legalName,
    partyBRepresentativeName:
      String(params.partyBRepresentativeName ?? "").trim() || partyB.representativeName,
    partyBRepresentativeTitle: titleB,
    sectorLabel: sector?.labelFr ?? sectorId,
    billingFrequencyLabel: String(params.billingFrequencyLabel ?? "hebdomadaire"),
    partyAIban: resolvePartyIban(params.partyAIban, partyA.ibanPro),
    partyBIban: resolvePartyIban(params.partyBIban, partyB.ibanPro),
    partyAIbanFormatted: formatSaIbanDisplay(
      resolvePartyIban(params.partyAIban, partyA.ibanPro),
    ),
    partyBIbanFormatted: formatSaIbanDisplay(
      resolvePartyIban(params.partyBIban, partyB.ibanPro),
    ),
  };
}

export function orgsPrefillIntoResolved(
  partyA: B2bOrgPrefillSource,
  partyB: B2bOrgPrefillSource,
  sectorId: string,
  params: B2bParams,
): B2bParams {
  const merged = applyOrgsToB2bParams(partyA, partyB, sectorId, params as Record<string, unknown>);
  return merged as B2bParams;
}

export type OfferingLineKind = "cabinet_sector" | "org_catalog" | "ad_hoc";

export type SelectedOfferingLine = {
  kind: OfferingLineKind | "sector" | "custom";
  id: string;
  label: string;
  unitPrice: number;
  unit?: string;
  quantity?: number;
  offeringId?: string;
  grilleLineId?: string;
  description?: string;
  lineType?: B2bOfferingLineType;
  direction?: B2bOfferingDirection;
  quotaQuantity?: number;
  periodLabel?: string;
  serviceLabel?: string;
  creditAmountUsd?: number;
  discountPercent?: number;
  discountCapUsd?: number;
  discountScope?: string;
  articleBody?: string;
};

export function normalizeOfferingKind(line: SelectedOfferingLine): OfferingLineKind {
  const raw = line.kind;
  if (raw === "cabinet_sector" || raw === "org_catalog" || raw === "ad_hoc") return raw;
  if (raw === "sector") return "cabinet_sector";
  if (line.offeringId) return "org_catalog";
  return "ad_hoc";
}

export function formatLineItemsBlock(lines: SelectedOfferingLine[]): string {
  if (lines.length === 0) return "_Aucune prestation sélectionnée._";
  return lines
    .map((l) => {
      const qty = l.quantity ?? 1;
      const sub = l.unitPrice * qty;
      const desc = l.description?.trim();
      const head = desc ? `**${l.label}** (${desc})` : `**${l.label}**`;
      return `- ${head} : ${l.unitPrice} USD × ${qty} (${l.unit ?? "forfait"}) = **${sub} USD**`;
    })
    .join("\n");
}

export function sumSelectedOfferings(lines: SelectedOfferingLine[]): number {
  return lines.reduce((acc, l) => {
    if (defaultLineType(l) !== "money") return acc;
    return acc + l.unitPrice * (l.quantity ?? 1);
  }, 0);
}