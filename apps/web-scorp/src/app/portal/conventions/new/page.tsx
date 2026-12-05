import { redirect } from "next/navigation";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { B2bAgreementFormBuilder } from "@/components/portal/b2b/B2bAgreementFormBuilder";
import { B2bConventionIntroBanner } from "@/components/portal/b2b/B2bConventionIntroBanner";
import { requireContractsPortalUser } from "@/lib/contracts/session-guard";
import { assertEngagementOrganization } from "@/lib/engagements/engagement-org-access";
import { facadePortalB2b } from "@/content/facade";
import { listSectors } from "@/lib/contracts/grille";

export default async function NewConventionPage({
  searchParams,
}: {
  searchParams: Promise<{ authorOrgId?: string }>;
}) {
  const { user } = await requireContractsPortalUser();
  const { authorOrgId } = await searchParams;
  if (!authorOrgId?.trim()) redirect("/portal/conventions");

  const orgCheck = await assertEngagementOrganization(user, authorOrgId.trim());
  if (!orgCheck.ok) redirect("/portal/conventions");

  const sectors = listSectors().map((s) => ({ id: s.id, labelFr: s.labelFr }));
  const orgName = orgCheck.org.legalName || orgCheck.org.displayName;

  return (
    <PortalPageFrame title={facadePortalB2b.newPageTitle} kicker={facadePortalB2b.listKicker}>
      <B2bConventionIntroBanner authorOrgName={orgName} />
      <B2bAgreementFormBuilder
        authorOrgId={orgCheck.org.id}
        authorOrgName={orgName}
        authorDefaultSectorId={orgCheck.org.defaultSectorId}
        sectors={sectors}
      />
    </PortalPageFrame>
  );
}