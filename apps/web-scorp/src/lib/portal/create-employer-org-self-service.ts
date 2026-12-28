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
import { syncOrgPortalAccessForUser } from "@/lib/portal/sync-org-portal-access";
import { resolveOptionalIbanPro } from "@/lib/banking/iban-api";

export type CreateEmployerOrgInput = {
  displayName: string;
  legalName: string;
  addressRp: string;
  defaultSectorId: string;
  representativeName: string;
  legalForm?: EmployerLegalForm;
  compensationPolicy?: CompensationPolicy;
  clientRecordId?: string;
  ibanPro?: string;
  bankAccountHolder?: string;
};

export async function createEmployerOrgSelfService(
  user: Pick<User, "id">,
  input: CreateEmployerOrgInput,
): Promise<{ organizationId: string } | { error: string }> {
  const compensationPolicy =
    input.compensationPolicy ?? defaultPolicyForSector(input.defaultSectorId);

  let ibanPro: string | null = null;
  let bankAccountHolder: string | null = null;
  if (input.ibanPro) {
    const resolved = resolveOptionalIbanPro(input.ibanPro);
    if ("error" in resolved) return { error: resolved.error };
    ibanPro = resolved.ibanPro;
  }
  if (input.bankAccountHolder?.trim()) {
    bankAccountHolder = input.bankAccountHolder.trim();
  }

  const profile = await scorpDb.userProfile.findUnique({
    where: { userId: user.id },
    select: { displayName: true },
  });

  let clientRecordId = input.clientRecordId;
  if (!clientRecordId) {
    const linked = await scorpDb.clientRecord.findFirst({
      where: { linkedUserId: user.id },
      select: { id: true },
    });
    clientRecordId = linked?.id;
  }

  const organizationId = await scorpDb.$transaction(async (tx) => {
  let resolvedClientRecordId = clientRecordId;
    if (!resolvedClientRecordId) {
      const created = await tx.clientRecord.create({
        data: {
          displayName: input.representativeName.trim() || profile?.displayName || input.displayName,
          linkedUserId: user.id,
          createdById: user.id,
        },
      });
      resolvedClientRecordId = created.id;
    }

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
        clientRecordId: resolvedClientRecordId,
        ibanPro,
        bankAccountHolder,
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

  await syncOrgPortalAccessForUser(user.id, { orgRole: OrgRole.CEO, becameActive: true });

  await scorpDb.moderationLog.create({
    data: {
      actorId: user.id,
      action: "employer_org_self_created",
      payload: { organizationId },
    },
  });

  const { notifyManagers } = await import("@/lib/portal/notify-managers");
  await notifyManagers({
    kind: "structure_self_service",
    title: "Structure auto-enregistrée",
    body: "Une nouvelle organisation employeur a été créée en self-service.",
    href: "/portal/reviews/structures",
  });

  return { organizationId };
}