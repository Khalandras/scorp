export const ORG_GRANT_KEYS = [
  "matters:read_personal",
  "matters:read_org_restricted",
  "matters:read_org_broad",
  "contracts:read_org",
  "contracts:write_org",
  "contracts:finalize_org",
  "org:manage_members",
] as const;

export type OrgGrantKey = (typeof ORG_GRANT_KEYS)[number];

export type OrgGrants = Partial<Record<OrgGrantKey, boolean>>;

export function parseOrgGrants(raw: unknown): OrgGrants {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: OrgGrants = {};
  for (const key of ORG_GRANT_KEYS) {
    if ((raw as Record<string, unknown>)[key] === true) out[key] = true;
  }
  return out;
}

export function hasOrgGrant(grants: OrgGrants, key: OrgGrantKey): boolean {
  return grants[key] === true;
}

/** PDG / représentant légal type entreprise cliente. */
export const ORG_GRANTS_CEO: OrgGrants = {
  "matters:read_personal": true,
  "matters:read_org_restricted": true,
  "matters:read_org_broad": true,
  "contracts:read_org": true,
  "contracts:write_org": true,
  "contracts:finalize_org": true,
  "org:manage_members": true,
};

export const ORG_GRANTS_EMPLOYEE: OrgGrants = {
  "matters:read_personal": true,
};

export const ORG_GRANTS_LEGAL_REP: OrgGrants = {
  ...ORG_GRANTS_CEO,
};

export const ORG_GRANTS_BY_ROLE: Record<string, OrgGrants> = {
  CEO: ORG_GRANTS_CEO,
  CO_OWNER: ORG_GRANTS_CEO,
  MANAGER: {
    "matters:read_personal": true,
    "matters:read_org_restricted": true,
    "matters:read_org_broad": true,
    "contracts:read_org": true,
    "contracts:write_org": true,
  },
  LEGAL_REP: ORG_GRANTS_LEGAL_REP,
  EMPLOYEE: ORG_GRANTS_EMPLOYEE,
  CUSTOM: {},
};

export function grantsForOrgRole(orgRole: string): OrgGrants {
  return ORG_GRANTS_BY_ROLE[orgRole] ?? ORG_GRANTS_EMPLOYEE;
}

export function mergeGrants(base: OrgGrants, patch: OrgGrants): OrgGrants {
  return { ...base, ...patch };
}

export type OrgAccessBadge =
  | "mandats_lecture"
  | "mandats_gestion"
  | "cdi_lecture"
  | "cdi_gestion"
  | "cdi_finalisation"
  | "b2b_signature"
  | "affaires_org"
  | "gouvernance_membres"
  | "fiche_structure";

export type OrgAccessSummary = {
  orgRole: string;
  status: string;
  isPatronTitulaire: boolean;
  badges: OrgAccessBadge[];
  grants: OrgGrants;
};

export function getOrgAccessSummary(input: {
  orgRole: string;
  status: string;
  grants: OrgGrants;
  userId: string;
  ownerUserId: string | null;
}): OrgAccessSummary {
  const { grants } = input;
  const isPatronTitulaire =
    input.orgRole === "CEO" &&
    input.status === "ACTIVE" &&
    input.ownerUserId != null &&
    input.ownerUserId === input.userId;

  const badges: OrgAccessBadge[] = [];
  if (hasOrgGrant(grants, "contracts:read_org")) badges.push("mandats_lecture");
  if (hasOrgGrant(grants, "contracts:finalize_org")) badges.push("mandats_gestion");
  if (hasOrgGrant(grants, "contracts:read_org")) badges.push("cdi_lecture");
  if (hasOrgGrant(grants, "contracts:write_org")) badges.push("cdi_gestion");
  if (hasOrgGrant(grants, "contracts:finalize_org")) badges.push("cdi_finalisation");
  if (hasOrgGrant(grants, "contracts:finalize_org")) badges.push("b2b_signature");
  if (
    hasOrgGrant(grants, "matters:read_org_broad") ||
    hasOrgGrant(grants, "matters:read_org_restricted")
  ) {
    badges.push("affaires_org");
  }
  if (hasOrgGrant(grants, "org:manage_members")) badges.push("gouvernance_membres");
  if (hasOrgGrant(grants, "org:manage_members") || hasOrgGrant(grants, "contracts:finalize_org")) {
    badges.push("fiche_structure");
  }

  return {
    orgRole: input.orgRole,
    status: input.status,
    isPatronTitulaire,
    badges,
    grants,
  };
}