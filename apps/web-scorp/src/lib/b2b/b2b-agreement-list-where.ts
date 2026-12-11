import type { InterOrgAgreementStatus, Prisma, User } from "@khalandras/db-scorp";
import { isContractsStaff } from "@/lib/contracts/access";
import { loadClientOrgContext } from "@/lib/org/client-org-context";
import { orgIdsWithB2bPortalAccess } from "@/lib/b2b/b2b-membership-org-ids";

type ListUser = Pick<User, "id" | "siteRole">;

export type BuildB2bAgreementListWhereOpts = {
  organizationId?: string;
  status?: InterOrgAgreementStatus;
  /** Orgs accessibles via membership (co-patron, grants contrats). */
  memberOrgIds?: string[];
};

export function buildB2bAgreementListWhere(
  user: ListUser,
  opts?: BuildB2bAgreementListWhereOpts,
): Prisma.InterOrgAgreementWhereInput {
  const clauses: Prisma.InterOrgAgreementWhereInput[] = [];

  if (!isContractsStaff(user)) {
    const memberOrgIds = opts?.memberOrgIds?.filter(Boolean) ?? [];
    const membershipParty: Prisma.InterOrgAgreementWhereInput[] =
      memberOrgIds.length > 0
        ? [
            { authorOrgId: { in: memberOrgIds } },
            { counterpartyOrgId: { in: memberOrgIds } },
          ]
        : [];
    clauses.push({
      OR: [
        { authorOrg: { OR: [{ ownerUserId: user.id }, { createdByUserId: user.id }] } },
        { counterpartyOrg: { OR: [{ ownerUserId: user.id }, { createdByUserId: user.id }] } },
        ...membershipParty,
      ],
    });
  }

  if (opts?.organizationId) {
    clauses.push({
      OR: [{ authorOrgId: opts.organizationId }, { counterpartyOrgId: opts.organizationId }],
    });
  }

  if (opts?.status) {
    clauses.push({ status: opts.status });
  }

  if (clauses.length === 0) return {};
  if (clauses.length === 1) return clauses[0]!;
  return { AND: clauses };
}

export async function buildB2bAgreementListWhereAsync(
  user: ListUser,
  opts?: Omit<BuildB2bAgreementListWhereOpts, "memberOrgIds">,
): Promise<Prisma.InterOrgAgreementWhereInput> {
  if (isContractsStaff(user)) {
    return buildB2bAgreementListWhere(user, opts);
  }
  const ctx = await loadClientOrgContext(user.id);
  const memberOrgIds = orgIdsWithB2bPortalAccess(ctx);
  return buildB2bAgreementListWhere(user, { ...opts, memberOrgIds });
}