import { deleteEngagementRecord } from "@/lib/engagements/engagement-delete";
import { deleteEmploymentContractRecord } from "@/lib/contracts/contract-delete";
import { ClientEngagementStatus, scorpDb } from "@khalandras/db-scorp";

export type EmployerOrgDeleteBlockers = {
  finalContracts: { id: string; employeeDisplayName: string }[];
  finalEngagements: { id: string; title: string }[];
};

export async function employerOrgDeleteBlockers(orgId: string): Promise<EmployerOrgDeleteBlockers> {
  const [finalContracts, finalEngagements] = await Promise.all([
    scorpDb.employmentContract.findMany({
      where: { employerOrganizationId: orgId, status: "FINAL" },
      select: { id: true, employeeDisplayName: true },
    }),
    scorpDb.clientEngagement.findMany({
      where: { organizationId: orgId, status: "FINAL" },
      select: { id: true, title: true },
    }),
  ]);
  return { finalContracts, finalEngagements };
}

export async function deleteEmployerOrganization(orgId: string): Promise<void> {
  const drafts = await scorpDb.employmentContract.findMany({
    where: { employerOrganizationId: orgId, status: "DRAFT" },
    select: {
      id: true,
      sheetPageCount: true,
      sheetFullPageCount: true,
      sheetFichePageCount: true,
    },
  });
  for (const c of drafts) {
    await deleteEmploymentContractRecord(c.id, c);
  }
  const draftEngagements = await scorpDb.clientEngagement.findMany({
    where: { organizationId: orgId, status: { not: ClientEngagementStatus.FINAL } },
    select: { id: true },
  });
  for (const e of draftEngagements) {
    await deleteEngagementRecord(e.id);
  }
  await scorpDb.employerOrganization.delete({ where: { id: orgId } });
}