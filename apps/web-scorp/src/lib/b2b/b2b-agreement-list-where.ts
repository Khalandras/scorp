import type { InterOrgAgreementStatus, Prisma, User } from "@khalandras/db-scorp";
import { isContractsStaff } from "@/lib/contracts/access";

type ListUser = Pick<User, "id" | "siteRole">;

export function buildB2bAgreementListWhere(
  user: ListUser,
  opts?: { organizationId?: string; status?: InterOrgAgreementStatus },
): Prisma.InterOrgAgreementWhereInput {
  const clauses: Prisma.InterOrgAgreementWhereInput[] = [];

  if (!isContractsStaff(user)) {
    clauses.push({
      OR: [
        { authorOrg: { OR: [{ ownerUserId: user.id }, { createdByUserId: user.id }] } },
        { counterpartyOrg: { OR: [{ ownerUserId: user.id }, { createdByUserId: user.id }] } },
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