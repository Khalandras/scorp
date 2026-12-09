import {
  CompensationPolicy,
  EmployerLegalForm,
  OrgRole,
  OrganizationMemberStatus,
  scorpDb,
  type User,
} from "@khalandras/db-scorp";
import { defaultPolicyForSector } from "@/lib/contracts/compensation-policies";
import { upsertOrganizationMemberInTx } from "@/lib/org/membership-service";
import { promoteClientIfNeeded } from "@/lib/portal/promote-client";

export type CreateEmployerOrgInput = {
  displayName: string;
  legalName: string;
  addressRp: string;
  defaultSectorId: string;
  representativeName: string;
  legalForm?: EmployerLegalForm;
  compensationPolicy?: CompensationPolicy;
  clientRecordId?: string;
};

export async function createEmployerOrgSelfService(
  user: Pick<User, "id">,
  input: CreateEmployerOrgInput,
): Promise<{ organizationId: string } | { error: string }> {
  const compensationPolicy =
    input.compensationPolicy ?? defaultPolicyForSector(input.defaultSectorId);

  let clientRecordId = input.clientRecordId;
  if (!clientRecordId) {
    const linked = await scorpDb.clientRecord.findFirst({
      where: { linkedUserId: user.id },
      select: { id: true },
    });
    clientRecordId = linked?.id;
  }

  const organizationId = await scorpDb.$transaction(async (tx) => {
    const org = await tx.employerOrganization.create({
      data: {
        displayName: input.displayName,
        legalName: input.legalName,
        addressRp: input.addressRp,
        defaultSectorId: input.defaultSectorId,
        legalForm: input.legalForm ?? EmployerLegalForm.LTD,
        compensationPolicy,
        representativeName: input.representativeName,
        ownerUserId: null,
        createdByUserId: user.id,
        clientRecordId: clientRecordId ?? null,
      },
    });

    const memberResult = await upsertOrganizationMemberInTx(tx, {
      organizationId: org.id,
      userId: user.id,
      orgRole: OrgRole.CEO,
      status: OrganizationMemberStatus.ACTIVE,
      actorUserId: user.id,
      transferPatron: true,
      reassignContractOwnership: false,
      syncRepresentativeName: false,
    });
    if (memberResult.error) {
      throw new Error(memberResult.error);
    }

    return org.id;
  });

  await promoteClientIfNeeded(user.id);

  await scorpDb.moderationLog.create({
    data: {
      actorId: user.id,
      action: "employer_org_self_created",
      payload: { organizationId },
    },
  });

  return { organizationId };
}