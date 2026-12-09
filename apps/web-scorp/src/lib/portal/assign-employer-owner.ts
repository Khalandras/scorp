import type { Prisma } from "@khalandras/db-scorp";
import { OrgRole, OrganizationMemberStatus } from "@khalandras/db-scorp";
import { upsertOrganizationMemberInTx } from "@/lib/org/membership-service";

type Tx = Prisma.TransactionClient;

export async function assignEmployerOwner(
  tx: Tx,
  organizationId: string,
  patronUserId: string,
  orgClientRecordId: string | null,
  actorUserId?: string,
): Promise<void> {
  void orgClientRecordId;
  const result = await upsertOrganizationMemberInTx(tx, {
    organizationId,
    userId: patronUserId,
    orgRole: OrgRole.CEO,
    status: OrganizationMemberStatus.ACTIVE,
    actorUserId: actorUserId ?? patronUserId,
    transferPatron: true,
    reassignContractOwnership: true,
  });
  if (result.error) {
    throw new Error(result.error);
  }
}