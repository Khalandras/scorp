import { CompensationPolicy, EmployerLegalForm, scorpDb, type User } from "@khalandras/db-scorp";
import { defaultPolicyForSector } from "@/lib/contracts/compensation-policies";
import { canEditInterOrgDraftAsync } from "@/lib/b2b/b2b-access";

export type CreateB2bCounterpartyOrgInput = {
  displayName: string;
  representativeName: string;
  defaultSectorId: string;
  authorOrgId: string;
};

export async function createB2bCounterpartyOrg(
  user: Pick<User, "id" | "siteRole">,
  input: CreateB2bCounterpartyOrgInput,
): Promise<{ organizationId: string } | { error: string }> {
  const displayName = input.displayName.trim();
  const representativeName = input.representativeName.trim();
  const sectorId = input.defaultSectorId.trim();
  if (displayName.length < 2 || representativeName.length < 2 || sectorId.length < 2) {
    return { error: "missing_fields" };
  }

  const author = await scorpDb.employerOrganization.findFirst({
    where: { id: input.authorOrgId, status: "ACTIVE" },
    select: {
      id: true,
      ownerUserId: true,
      createdByUserId: true,
      status: true,
      clientRecordId: true,
    },
  });
  if (!author) return { error: "author_not_found" };
  if (!(await canEditInterOrgDraftAsync(user, author))) return { error: "forbidden" };

  const compensationPolicy = defaultPolicyForSector(sectorId) as CompensationPolicy;

  const organizationId = await scorpDb.$transaction(async (tx) => {
    const org = await tx.employerOrganization.create({
      data: {
        displayName,
        legalName: displayName,
        addressRp: "San Andreas, adresse à préciser par la structure.",
        defaultSectorId: sectorId,
        legalForm: EmployerLegalForm.LTD,
        compensationPolicy,
        representativeName,
        ownerUserId: null,
        createdByUserId: user.id,
        clientRecordId: author.clientRecordId,
      },
    });
    return org.id;
  });

  await scorpDb.moderationLog.create({
    data: {
      actorId: user.id,
      action: "b2b_counterparty_org_created",
      payload: { organizationId, authorOrgId: input.authorOrgId, displayName },
    },
  });

  return { organizationId };
}