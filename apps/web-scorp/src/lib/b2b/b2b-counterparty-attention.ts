import type { Prisma, User } from "@khalandras/db-scorp";
import { InterOrgAgreementStatus } from "@khalandras/db-scorp";
import { isContractsStaff } from "@/lib/contracts/access";
import { buildB2bAgreementListWhere } from "@/lib/b2b/b2b-agreement-list-where";
import { orgIdsWithB2bPortalAccess } from "@/lib/b2b/b2b-membership-org-ids";
import { loadClientOrgContext } from "@/lib/org/client-org-context";

const COUNTERPARTY_ACTION_STATUSES: InterOrgAgreementStatus[] = [
  InterOrgAgreementStatus.DRAFT,
  InterOrgAgreementStatus.PENDING_COUNTERPARTY,
  InterOrgAgreementStatus.PENDING_DUAL_SIGNATURE,
];

/** Accords où l'utilisateur est partie B et doit prêter attention. */
export async function buildB2bCounterpartyAttentionWhere(
  user: Pick<User, "id" | "siteRole">,
): Promise<Prisma.InterOrgAgreementWhereInput> {
  if (isContractsStaff(user)) {
    return { id: { in: [] } };
  }
  const ctx = await loadClientOrgContext(user.id);
  const memberOrgIds = orgIdsWithB2bPortalAccess(ctx);
  if (memberOrgIds.length === 0) {
    return { id: { in: [] } };
  }
  return {
    AND: [
      buildB2bAgreementListWhere(user, { memberOrgIds }),
      { counterpartyOrgId: { in: memberOrgIds } },
      {
        OR: [
          {
            status: InterOrgAgreementStatus.DRAFT,
            counterpartySharedAt: { not: null },
          },
          {
            status: {
              in: [
                InterOrgAgreementStatus.PENDING_COUNTERPARTY,
                InterOrgAgreementStatus.PENDING_DUAL_SIGNATURE,
              ],
            },
          },
        ],
      },
    ],
  };
}

export function isIncomingB2bForOrg(input: {
  orgId: string;
  authorOrgId: string;
  counterpartyOrgId: string;
  status: string;
  counterpartySharedAt: Date | null;
}): boolean {
  if (input.counterpartyOrgId !== input.orgId) return false;
  if (input.status === "DRAFT") return input.counterpartySharedAt != null;
  return COUNTERPARTY_ACTION_STATUSES.includes(input.status as InterOrgAgreementStatus);
}