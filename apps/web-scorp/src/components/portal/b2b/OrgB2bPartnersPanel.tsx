import Link from "next/link";
import { OrgB2bServiceCatalogPanel } from "@/components/portal/b2b/OrgB2bServiceCatalogPanel";
import { facadePortalB2b, facadePortalContracts, facadePortalEngagements } from "@/content/facade";

export type OrgB2bAgreementRow = {
  id: string;
  title: string;
  status: string;
  reference: string;
  authorOrgId: string;
  counterpartyOrgId: string;
  authorOrg: { displayName: string };
  counterpartyOrg: { displayName: string };
  updatedAt: Date;
};

export function OrgB2bPartnersPanel({
  orgId,
  orgDisplayName,
  agreements,
  approvedOfferingCount = 0,
}: {
  orgId: string;
  orgDisplayName: string;
  agreements: OrgB2bAgreementRow[];
  approvedOfferingCount?: number;
}) {
  return (
    <div className="portal-card space-y-4 p-6">
      <div>
        <h2 className="text-sm font-medium text-white">{facadePortalB2b.tabDossierLabel}</h2>
        <p className="mt-1 text-xs text-[var(--scorp-muted)]">{facadePortalB2b.tabDossierLead}</p>
      </div>
      <OrgB2bServiceCatalogPanel organizationId={orgId} />
      <div className="flex flex-wrap gap-2">
        <Link
          href={`/portal/conventions/new?authorOrgId=${encodeURIComponent(orgId)}`}
          className="scorp-btn-primary text-sm"
        >
          {facadePortalContracts.dossierInterOrgContract}
        </Link>
        <Link href="/portal/conventions" className="scorp-btn-secondary text-sm">
          {facadePortalEngagements.linkToB2bHub}
        </Link>
      </div>
      {agreements.length === 0 ? (
        <div className="space-y-2 text-sm text-[var(--scorp-muted)]">
          <p>{facadePortalB2b.emptyList}</p>
          {approvedOfferingCount > 0 ? (
            <p className="text-xs text-[var(--scorp-gold)]/90">{facadePortalB2b.emptyListApprovedCatalogHint}</p>
          ) : null}
        </div>
      ) : (
        <ul className="divide-y divide-[var(--scorp-border)] text-sm">
          {agreements.map((a) => {
            const role =
              a.authorOrgId === orgId
                ? `Rédacteur · vs ${a.counterpartyOrg.displayName}`
                : `Contrepartie · vs ${a.authorOrg.displayName}`;
            return (
              <li key={a.id} className="py-2">
                <Link href={`/portal/conventions/${a.id}`} className="block hover:underline">
                  <span className="text-white">{a.title}</span>
                  <span className="mt-0.5 block text-xs text-[var(--scorp-muted)]">
                    {a.reference} · {a.status} · {role}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-xs text-[var(--scorp-muted)]">
        Structure courante : {orgDisplayName}. Les mandats avec le cabinet sont dans l&apos;onglet Mandats cabinet.
      </p>
    </div>
  );
}