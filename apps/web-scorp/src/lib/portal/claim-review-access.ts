import { isContractsStaff } from "@/lib/contracts/access";
import { loadClientOrgContext } from "@/lib/org/client-org-context";
import { canManageOrgMembersForOrg } from "@/lib/org/org-leadership";
import { hasOrgGrant } from "@/lib/org/grants";
import { hasMinRole } from "@/lib/site-role";
import { AccountClaimKind, OrgRole, SiteRole, type AccountClaimRequest, type User } from "@khalandras/db-scorp";

export function canReviewAccountClaimsAsCabinet(
  user: Pick<User, "siteRole" | "isCeo" | "khandralasModerator">,
): boolean {
  return (
    user.isCeo ||
    user.khandralasModerator ||
    isContractsStaff(user) ||
    hasMinRole(user.siteRole, SiteRole.MANAGER)
  );
}

/** @deprecated Utiliser canReviewAccountClaimsAsCabinet */
export function canReviewAccountClaims(
  user: Pick<User, "siteRole" | "isCeo" | "khandralasModerator">,
): boolean {
  return canReviewAccountClaimsAsCabinet(user);
}

export function canReviewEmployerOrgClaimAsPatron(
  user: Pick<User, "id">,
  claim: Pick<AccountClaimRequest, "kind" | "employerOrgId" | "requestedOrgRole" | "requesterUserId">,
  ctx: Awaited<ReturnType<typeof loadClientOrgContext>>,
): boolean {
  if (claim.kind !== AccountClaimKind.EMPLOYER_ORG || !claim.employerOrgId) return false;
  if (claim.requesterUserId === user.id) return false;
  const role = claim.requestedOrgRole;
  if (role !== OrgRole.CO_OWNER && role !== OrgRole.MANAGER) return false;
  return canManageOrgMembersForOrg(ctx, claim.employerOrgId);
}

export async function canApproveAccountClaim(
  user: Pick<User, "id" | "siteRole" | "isCeo" | "khandralasModerator">,
  claim: Pick<
    AccountClaimRequest,
    "kind" | "employerOrgId" | "requestedOrgRole" | "requesterUserId"
  >,
): Promise<boolean> {
  if (claim.kind === AccountClaimKind.CLIENT_RECORD) {
    return canReviewAccountClaimsAsCabinet(user);
  }
  if (claim.kind !== AccountClaimKind.EMPLOYER_ORG) return false;

  const requested = claim.requestedOrgRole ?? OrgRole.CEO;
  if (requested === OrgRole.CEO) {
    return canReviewAccountClaimsAsCabinet(user);
  }

  if (canReviewAccountClaimsAsCabinet(user)) return true;

  const ctx = await loadClientOrgContext(user.id);
  return canReviewEmployerOrgClaimAsPatron(user, claim, ctx);
}

export function patronManageableOrgIds(ctx: Awaited<ReturnType<typeof loadClientOrgContext>>): string[] {
  const ids = new Set<string>();
  for (const m of ctx.memberships) {
    if (m.status !== "ACTIVE") continue;
    if (hasOrgGrant(m.grants, "org:manage_members")) ids.add(m.organizationId);
  }
  return [...ids];
}