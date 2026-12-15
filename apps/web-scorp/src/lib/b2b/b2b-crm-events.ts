import { createCrmInteraction } from "@/lib/portal/crm-interactions";
import { CrmInteractionKind, scorpDb } from "@khalandras/db-scorp";

export async function logB2bCrmForCounterparty(input: {
  authorUserId: string;
  counterpartyOrgId: string;
  authorOrgId: string;
  agreementId: string;
  reference: string;
  title: string;
  summaryVerb: string;
}) {
  const authorOrg = await scorpDb.employerOrganization.findUnique({
    where: { id: input.authorOrgId },
    select: { displayName: true },
  });
  const authorLabel = authorOrg?.displayName ?? "Partenaire";
  const summary = `${input.summaryVerb} : ${input.title} (${input.reference}) de ${authorLabel}. Voir /portal/conventions/${input.agreementId}`;
  await createCrmInteraction({
    authorUserId: input.authorUserId,
    organizationId: input.counterpartyOrgId,
    kind: CrmInteractionKind.SYSTEM,
    summary,
  });
}

export async function logB2bCrmForAuthor(input: {
  authorUserId: string;
  authorOrgId: string;
  agreementId: string;
  reference: string;
  title: string;
  summary: string;
}) {
  await createCrmInteraction({
    authorUserId: input.authorUserId,
    organizationId: input.authorOrgId,
    kind: CrmInteractionKind.SYSTEM,
    summary: `${input.summary} (${input.reference}) · /portal/conventions/${input.agreementId}`,
  });
}