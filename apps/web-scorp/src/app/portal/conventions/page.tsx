import Link from "next/link";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { B2bAgreementsList } from "@/components/portal/b2b/B2bAgreementsList";
import { B2bConventionsHelp } from "@/components/portal/b2b/B2bConventionsHelp";
import { B2bCabinetListFootnote } from "@/components/portal/b2b/B2bNextStepBanner";
import { facadePortalB2b } from "@/content/facade";
import { requireContractsPortalUser } from "@/lib/contracts/session-guard";
import { listEngagementOrganizations } from "@/lib/engagements/engagement-org-access";

export default async function ConventionsListPage({
  searchParams,
}: {
  searchParams: Promise<{ org?: string }>;
}) {
  const { user } = await requireContractsPortalUser();
  const { org } = await searchParams;
  const orgs = await listEngagementOrganizations(user);
  const selectedOrg = org?.trim() || orgs[0]?.id;

  return (
    <PortalPageFrame title={facadePortalB2b.listTitle} kicker={facadePortalB2b.listKicker} headingLayout="inline">
      <p className="text-sm text-[var(--scorp-muted)]">{facadePortalB2b.listLead}</p>
      <B2bConventionsHelp />
      {orgs.length > 0 ? (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {orgs.map((o) => (
            <Link
              key={o.id}
              href={`/portal/conventions?org=${encodeURIComponent(o.id)}`}
              className={`text-xs ${o.id === selectedOrg ? "text-[var(--scorp-gold)]" : "scorp-link text-[var(--scorp-muted)]"}`}
            >
              {o.displayName}
            </Link>
          ))}
          {selectedOrg ? (
            <Link
              href={`/portal/conventions/new?authorOrgId=${encodeURIComponent(selectedOrg)}`}
              className="scorp-btn-primary text-sm"
            >
              {facadePortalB2b.newButton}
            </Link>
          ) : null}
        </div>
      ) : (
        <p className="mt-6 text-sm text-[var(--scorp-muted)]">Créez d&apos;abord une structure employeur.</p>
      )}
      <div className="mt-4">
        <B2bAgreementsList organizationId={selectedOrg} />
      </div>
      <B2bCabinetListFootnote />
    </PortalPageFrame>
  );
}