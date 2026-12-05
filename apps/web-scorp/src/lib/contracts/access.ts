import { hasMinRole } from "@/lib/session";
import {
  type ClientOrgContext,
  loadClientOrgContext,
  membershipForOrg,
} from "@/lib/org/client-org-context";
import { hasOrgGrant } from "@/lib/org/grants";
import { SiteRole, type EmploymentContract, type User, scorpDb } from "@khalandras/db-scorp";

export function isContractsStaff(user: Pick<User, "siteRole">): boolean {
  return hasMinRole(user.siteRole, SiteRole.ASSISTANT);
}

export function canAccessContractsModule(user: Pick<User, "siteRole">): boolean {
  return hasMinRole(user.siteRole, SiteRole.CLIENT);
}

function contractOrgId(
  contract: Pick<EmploymentContract, "employerOrganizationId">,
): string | null {
  return contract.employerOrganizationId ?? null;
}

async function orgContractAllowed(
  userId: string,
  organizationId: string,
  grant: "contracts:read_org" | "contracts:write_org" | "contracts:finalize_org",
  ctx?: ClientOrgContext,
): Promise<boolean> {
  const orgCtx = ctx ?? (await loadClientOrgContext(userId));
  const member = membershipForOrg(orgCtx, organizationId);
  if (!member) return false;
  return hasOrgGrant(member.grants, grant);
}

export async function canReadContract(
  user: Pick<User, "id" | "siteRole">,
  contract: Pick<EmploymentContract, "ownerUserId" | "createdByUserId" | "employerOrganizationId">,
  ctx?: ClientOrgContext,
): Promise<boolean> {
  if (isContractsStaff(user)) return true;
  if (contract.ownerUserId === user.id) return true;
  const orgId = contractOrgId(contract);
  if (orgId) {
    return orgContractAllowed(user.id, orgId, "contracts:read_org", ctx);
  }
  return false;
}

export async function canWriteContract(
  user: Pick<User, "id" | "siteRole">,
  contract: Pick<EmploymentContract, "ownerUserId" | "status" | "employerOrganizationId">,
  ctx?: ClientOrgContext,
): Promise<boolean> {
  if (contract.status !== "DRAFT") return false;
  if (isContractsStaff(user)) return true;
  if (contract.ownerUserId === user.id) return true;
  const orgId = contractOrgId(contract);
  if (orgId) {
    return orgContractAllowed(user.id, orgId, "contracts:write_org", ctx);
  }
  return false;
}

export async function canDeleteContract(
  user: Pick<User, "id" | "siteRole">,
  contract: Pick<
    EmploymentContract,
    "ownerUserId" | "status" | "employerOrganizationId" | "createdByUserId"
  >,
  ctx?: ClientOrgContext,
): Promise<boolean> {
  if (contract.status === "DRAFT") {
    return canWriteContract(user, contract, ctx);
  }
  if (contract.status !== "FINAL") return false;
  if (hasMinRole(user.siteRole, SiteRole.MANAGER)) return true;
  const orgId = contractOrgId(contract);
  if (orgId) {
    return orgContractAllowed(user.id, orgId, "contracts:write_org", ctx);
  }
  return false;
}

export async function canReopenContract(
  user: Pick<User, "id" | "siteRole">,
  contract: Pick<
    EmploymentContract,
    "ownerUserId" | "status" | "employerOrganizationId" | "employerKind"
  >,
  ctx?: ClientOrgContext,
): Promise<boolean> {
  if (contract.status !== "FINAL") return false;
  if (isContractsStaff(user)) return true;
  const orgId = contractOrgId(contract);
  if (orgId) {
    return orgContractAllowed(user.id, orgId, "contracts:write_org", ctx);
  }
  return contract.ownerUserId === user.id;
}

export async function canFinalizeOrgContract(
  user: Pick<User, "id" | "siteRole">,
  contract: Pick<EmploymentContract, "employerOrganizationId" | "status">,
  ctx?: ClientOrgContext,
): Promise<boolean> {
  if (contract.status !== "DRAFT") return false;
  if (isContractsStaff(user)) return true;
  const orgId = contractOrgId(contract);
  if (!orgId) return false;
  return orgContractAllowed(user.id, orgId, "contracts:finalize_org", ctx);
}

export function listContractsScope(user: Pick<User, "id" | "siteRole">) {
  if (isContractsStaff(user)) return { staffView: true as const };
  return { staffView: false as const, ownerUserId: user.id };
}

/** Contrats org visibles pour un membre (hors staff). */
export async function orgContractIdsForUser(userId: string): Promise<string[]> {
  const ctx = await loadClientOrgContext(userId);
  const orgIds = ctx.memberships
    .filter((m) => m.status === "ACTIVE" && hasOrgGrant(m.grants, "contracts:read_org"))
    .map((m) => m.organizationId);
  if (!orgIds.length) return [];
  const rows = await scorpDb.employmentContract.findMany({
    where: { employerOrganizationId: { in: orgIds } },
    select: { id: true },
  });
  return rows.map((r) => r.id);
}