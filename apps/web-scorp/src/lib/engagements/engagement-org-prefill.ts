import type { EngagementParams } from "@/lib/contracts/engagements/engagement-params-base";

export type OrgPrefillSource = {
  legalName: string;
  displayName: string;
  representativeName: string;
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