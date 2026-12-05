import { OrgRole, type Prisma } from "@khalandras/db-scorp";
import { ORG_GRANTS_CEO } from "@/lib/org/grants";

type Tx = Prisma.TransactionClient;

export async function assignEmployerOwner(
  tx: Tx,
  organizationId: string,
  patronUserId: string,
  orgClientRecordId: string | null,
): Promise<void> {
  const now = new Date();
  await tx.employerOrganization.update({
    where: { id: organizationId },
    data: {
      ownerUserId: patronUserId,
      patronAssignedAt: now,
    },
  });

  await tx.organizationMember.upsert({
    where: {
      organizationId_userId: { organizationId, userId: patronUserId },
    },
    create: {
      organizationId,
      userId: patronUserId,
      orgRole: OrgRole.CEO,
      grants: ORG_GRANTS_CEO,
      status: "ACTIVE",
    },
    update: {
      orgRole: OrgRole.CEO,
      grants: ORG_GRANTS_CEO,
      status: "ACTIVE",
    },
  });

  if (orgClientRecordId) {
    await tx.clientRecord.updateMany({
      where: { id: orgClientRecordId, linkedUserId: null },
      data: { linkedUserId: patronUserId },
    });
  }

  await tx.employmentContract.updateMany({
    where: { employerOrganizationId: organizationId },
    data: { ownerUserId: patronUserId },
  });
}