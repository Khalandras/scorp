import { canGenerateAdminMandates } from "@/lib/admin/mandate-access";
import {
  type ClientOrgContext,
  loadClientOrgContext,
  membershipForOrg,
} from "@/lib/org/client-org-context";
import { hasOrgGrant } from "@/lib/org/grants";
import type { MatterAccessUser } from "@/lib/matter-access";
import { hasMinRole } from "@/lib/session";
import { ClientEngagementStatus, SiteRole } from "@khalandras/db-scorp";
import { getTemplate } from "@/lib/contracts/engagements/engagement-registry";

export function canGenerateEngagements(user: MatterAccessUser): boolean {
  return canGenerateAdminMandates(user);
}

export function canAccessEngagementTemplate(
  user: MatterAccessUser,
  templateId: string,
): boolean {
  const template = getTemplate(templateId);
  if (template.audience === "manager") {
    return canGenerateEngagements(user);
  }
  return hasMinRole(user.siteRole, SiteRole.ASSISTANT) || canGenerateEngagements(user);
}

export function canEditEngagement(
  user: MatterAccessUser,
  row: { createdByUserId: string },
): boolean {
  if (canGenerateEngagements(user)) return true;
  return row.createdByUserId === user.id;
}

export async function canDeleteEngagement(
  user: MatterAccessUser,
  row: {
    createdByUserId: string;
    status: ClientEngagementStatus;
    organizationId: string | null;
  },
  ctx?: ClientOrgContext,
): Promise<boolean> {
  if (row.status === ClientEngagementStatus.DRAFT) {
    return canEditEngagement(user, row);
  }
  if (row.status !== ClientEngagementStatus.FINAL) {
    return canEditEngagement(user, row);
  }
  if (hasMinRole(user.siteRole, SiteRole.MANAGER)) return true;
  if (row.organizationId) {
    const orgCtx = ctx ?? (await loadClientOrgContext(user.id));
    const member = membershipForOrg(orgCtx, row.organizationId);
    if (member && hasOrgGrant(member.grants, "contracts:write_org")) return true;
  }
  return false;
}