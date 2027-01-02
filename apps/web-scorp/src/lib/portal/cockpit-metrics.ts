import { buildB2bCounterpartyAttentionWhere } from "@/lib/b2b/b2b-counterparty-attention";
import { buildB2bAgreementListWhere } from "@/lib/b2b/b2b-agreement-list-where";
import { orgIdsWithB2bPortalAccess } from "@/lib/b2b/b2b-membership-org-ids";
import { isContractsStaff } from "@/lib/contracts/access";
import { loadClientActNews, loadClientActReviewQueue } from "@/lib/legal-acts/client-act-alerts";
import { inboxListWhere, isInboxStaff } from "@/lib/inbox/inbox-access";
import {
  canViewAllMatters,
  isStaffMatterUser,
  type MatterAccessUser,
} from "@/lib/matter-access";
import { canReviewAccountClaimsAsCabinet } from "@/lib/portal/claim-review-access";
import { patronManageableOrgIds } from "@/lib/portal/claim-review-access";
import { countPendingAccountClaims, countPendingEmployerClaimsForOrgs } from "@/lib/portal/account-claims";
import { countUnacknowledgedSelfServiceOrgs } from "@/lib/portal/ack-moderation-log";
import { buildMatterListWhere } from "@/lib/matter-list-query";
import { loadClientOrgContext } from "@/lib/org/client-org-context";
import {
  AssignmentRole,
  InterOrgAgreementStatus,
  InterOrgCabinetVisaStatus,
  MatterStatus,
  type User,
  scorpDb,
} from "@khalandras/db-scorp";

export type PortalCockpitMetrics = {
  waitingInboxCount: number;
  urgentDeadlinesCount: number;
  unassignedMattersCount: number;
  pendingB2bCount: number;
  pendingAccountClaimsCount: number;
  pendingPatronOrgClaimsCount: number;
  selfServiceOrgsUnacknowledged: number;
  /** Actes remis par des clients, à valider (cabinet). */
  clientActsReviewCount: number;
  /** Actes validés ou renvoyés, pas encore ouverts (client). */
  clientActsNewsCount: number;
};

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function matterListParamsForMetrics(user: MatterAccessUser) {
  if (canViewAllMatters(user)) return { assigned: "all" as const };
  if (isStaffMatterUser(user)) return { assigned: "me" as const };
  return {};
}

export async function loadPortalCockpitMetrics(
  user: MatterAccessUser & Pick<User, "id" | "siteRole">,
): Promise<PortalCockpitMetrics> {
  const staff = isInboxStaff(user);
  const inboxBase = await inboxListWhere(user);
  const inboxStatus = staff ? "WAITING_CABINET" : "WAITING_CLIENT";

  const orgContext = await loadClientOrgContext(user.id);
  const matterBase = buildMatterListWhere(user, matterListParamsForMetrics(user), orgContext);
  const now = new Date();
  const deadlineCeil = new Date(now.getTime() + SEVEN_DAYS_MS);
  const deadlineWhere = {
    AND: [
      matterBase,
      { status: MatterStatus.OPEN },
      { nextDeadlineAt: { gte: now, lte: deadlineCeil } },
    ],
  };

  const unassignedWhere = canViewAllMatters(user)
    ? {
        AND: [
          matterBase,
          { status: MatterStatus.OPEN },
          { assignments: { none: { role: AssignmentRole.LEAD } } },
        ],
      }
    : null;

  const b2bWhere = isContractsStaff(user)
    ? {
        OR: [
          { status: InterOrgAgreementStatus.PENDING_CABINET },
          {
            status: InterOrgAgreementStatus.ACTIVE,
            cabinetVisaStatus: InterOrgCabinetVisaStatus.PENDING,
          },
        ],
      }
    : await buildB2bCounterpartyAttentionWhere(user);

  const claimsReviewer = canReviewAccountClaimsAsCabinet(user);
  const manageableOrgs = patronManageableOrgIds(orgContext);

  const [
    waitingInboxCount,
    urgentDeadlinesCount,
    unassignedMattersCount,
    pendingB2bCount,
    pendingAccountClaimsCount,
    pendingPatronOrgClaimsCount,
    selfServiceOrgsUnacknowledged,
    clientActsReview,
    clientActsNews,
  ] =
    await Promise.all([
      scorpDb.inboxThread.count({
        where: { AND: [inboxBase, { status: inboxStatus }] },
      }),
      scorpDb.matter.count({ where: deadlineWhere }),
      unassignedWhere ? scorpDb.matter.count({ where: unassignedWhere }) : Promise.resolve(0),
      scorpDb.interOrgAgreement.count({ where: b2bWhere }),
      claimsReviewer ? countPendingAccountClaims() : Promise.resolve(0),
      manageableOrgs.length > 0
        ? countPendingEmployerClaimsForOrgs(manageableOrgs)
        : Promise.resolve(0),
      claimsReviewer ? countUnacknowledgedSelfServiceOrgs() : Promise.resolve(0),
      loadClientActReviewQueue(user),
      loadClientActNews(user),
    ]);

  return {
    waitingInboxCount,
    urgentDeadlinesCount,
    unassignedMattersCount,
    pendingB2bCount,
    pendingAccountClaimsCount,
    pendingPatronOrgClaimsCount,
    selfServiceOrgsUnacknowledged,
    clientActsReviewCount: clientActsReview.count,
    clientActsNewsCount: clientActsNews.length,
  };
}