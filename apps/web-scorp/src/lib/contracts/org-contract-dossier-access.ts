import {
  type ClientOrgContext,
  loadClientOrgContext,
  membershipForOrg,
} from "@/lib/org/client-org-context";
import { hasOrgGrant, parseOrgGrants, type OrgGrants } from "@/lib/org/grants";
import { hasMinRole } from "@/lib/session";
import type { EmployerOrganization, User } from "@khalandras/db-scorp";
import { SiteRole } from "@khalandras/db-scorp";
import { canCreateContractOnOrg } from "@/lib/contracts/org-access";

export function canViewOrgContractDossierSync(
  user: Pick<User, "id" | "siteRole">,
  org: Pick<EmployerOrganization, "id" | "ownerUserId" | "createdByUserId" | "status">,
  membershipGrants: unknown,
): boolean {
  if (org.status !== "ACTIVE") return false;
  if (canCreateContractOnOrg(user, org)) return true;
  const grants: OrgGrants =
    typeof membershipGrants === "object" && membershipGrants !== null
      ? parseOrgGrants(membershipGrants)
      : {};
  if (hasOrgGrant(grants, "contracts:read_org")) return true;
  return false;
}

export async function canViewOrgContractDossier(
  user: Pick<User, "id" | "siteRole">,
  org: Pick<EmployerOrganization, "id" | "ownerUserId" | "createdByUserId" | "status">,
  ctx?: ClientOrgContext,
): Promise<boolean> {
  if (org.status !== "ACTIVE") return false;
  if (hasMinRole(user.siteRole, SiteRole.ASSISTANT)) return true;
  const orgCtx = ctx ?? (await loadClientOrgContext(user.id));
  if (canCreateContractOnOrg(user, org, orgCtx)) return true;
  const member = membershipForOrg(orgCtx, org.id);
  if (!member) return false;
  return hasOrgGrant(member.grants, "contracts:read_org");
}