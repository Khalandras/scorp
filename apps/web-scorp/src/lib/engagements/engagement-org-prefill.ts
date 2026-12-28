import { normalizeSaIban } from "@/lib/banking/sa-iban";
import type { EngagementParams } from "@/lib/contracts/engagements/engagement-params-base";

export type OrgPrefillSource = {
  legalName: string;
  displayName: string;
  representativeName: string;
  ibanPro?: string | null;
};

export function applyOrgToEngagementParams(
  org: OrgPrefillSource,
  params: Record<string, unknown>,
): Record<string, unknown> {
  const title =
    String(params.clientRepresentativeTitle ?? "").trim() || "Représentant habilité";
  return {
    ...params,
    clientLegalName: org.legalName,
    clientRepresentativeName: org.representativeName,
    clientRepresentativeTitle: title,
    clientIban:
      normalizeSaIban(String(params.clientIban ?? "")) ?? normalizeSaIban(org.ibanPro) ?? "",
  };
}

export function orgPrefillIntoResolved(
  org: OrgPrefillSource,
  params: EngagementParams,
): EngagementParams {
  return {
    ...params,
    clientLegalName: org.legalName,
    clientRepresentativeName: org.representativeName,
    clientRepresentativeTitle:
      String(params.clientRepresentativeTitle ?? "").trim() || "Représentant habilité",
  };
}