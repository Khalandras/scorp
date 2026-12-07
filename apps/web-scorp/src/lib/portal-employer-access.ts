import { isContractsStaff } from "@/lib/contracts/access";
import { loadClientOrgContext, type ClientOrgContext } from "@/lib/org/client-org-context";
import { hasOrgGrant, type OrgGrantKey } from "@/lib/org/grants";
import type { MatterAccessUser } from "@/lib/matter-access";
import { canGenerateEngagements } from "@/lib/engagements/engagement-access";
import {
  type EmployerLegalForm,
  scorpDb,
  SiteRole,
  type User,
} from "@khalandras/db-scorp";

const EMPLOYER_PORTAL_GRANTS: OrgGrantKey[] = [
  "contracts:read_org",
  "contracts:write_org",
  "contracts:finalize_org",
  "org:manage_members",
];

function membershipHasEmployerGrant(ctx: ClientOrgContext): boolean {
  for (const m of ctx.memberships) {
    if (m.status !== "ACTIVE") continue;
    for (const key of EMPLOYER_PORTAL_GRANTS) {
      if (hasOrgGrant(m.grants, key)) return true;
    }
  }
  return false;
}

export function hasEmployerPortalAccessFromContext(
  user: Pick<User, "siteRole">,
  ctx: ClientOrgContext,
  ownsOrg: boolean,
): boolean {
  if (isContractsStaff(user)) return true;
  if (ownsOrg) return true;
  if (membershipHasEmployerGrant(ctx)) return true;
  return false;
}

/** Accès menu Entreprises (personnel, conventions par structure). */
export async function hasEmployerPortalAccess(
  user: Pick<User, "id" | "siteRole">,
  ctx?: ClientOrgContext,
): Promise<boolean> {
  if (isContractsStaff(user)) return true;
  const orgCtx = ctx ?? (await loadClientOrgContext(user.id));
  const owned = await scorpDb.employerOrganization.count({
    where: { status: "ACTIVE", ownerUserId: user.id },
  });
  if (owned > 0) return true;
  if (membershipHasEmployerGrant(orgCtx)) return true;
  const createdWithoutOwner = await scorpDb.employerOrganization.count({
    where: { status: "ACTIVE", ownerUserId: null, createdByUserId: user.id },
  });
  return createdWithoutOwner > 0;
}

export type AccessibleEmployerOrg = {
  id: string;
  displayName: string;
  legalName: string;
  representativeName: string | null;
  logoStorageKey: string | null;
  defaultSectorId: string | null;
  ownerUserId: string | null;
  legalForm: EmployerLegalForm;
};

export async function listAccessibleEmployerOrganizations(
  user: MatterAccessUser,
): Promise<AccessibleEmployerOrg[]> {
  if (isContractsStaff(user) || canGenerateEngagements(user)) {
    return scorpDb.employerOrganization.findMany({
      where: { status: "ACTIVE" },
      orderBy: { displayName: "asc" },
      select: {
        id: true,
        displayName: true,
        legalName: true,
        representativeName: true,
        logoStorageKey: true,
        defaultSectorId: true,
        ownerUserId: true,
        legalForm: true,
      },
    });
  }

  const ctx = await loadClientOrgContext(user.id);
  const orgIdsFromGrants = ctx.memberships
    .filter((m) => m.status === "ACTIVE")
    .filter((m) => EMPLOYER_PORTAL_GRANTS.some((key) => hasOrgGrant(m.grants, key)))
    .map((m) => m.organizationId);

  return scorpDb.employerOrganization.findMany({
    where: {
      status: "ACTIVE",
      OR: [
        { ownerUserId: user.id },
        { AND: [{ ownerUserId: null }, { createdByUserId: user.id }] },
        ...(orgIdsFromGrants.length > 0 ? [{ id: { in: orgIdsFromGrants } }] : []),
      ],
    },
    orderBy: { displayName: "asc" },
    select: {
      id: true,
      displayName: true,
      legalName: true,
      representativeName: true,
      logoStorageKey: true,
      defaultSectorId: true,
      ownerUserId: true,
      legalForm: true,
    },
  });
}

export function canCreateEmployerOrgOnPortal(user: Pick<User, "id" | "siteRole">): boolean {
  return isContractsStaff(user);
}

export function isPatronClientOnly(user: Pick<User, "siteRole">): boolean {
  return user.siteRole === SiteRole.CLIENT;
}