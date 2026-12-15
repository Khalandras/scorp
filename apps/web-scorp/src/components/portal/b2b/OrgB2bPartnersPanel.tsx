import Link from "next/link";
import { OrgB2bServiceCatalogPanel } from "@/components/portal/b2b/OrgB2bServiceCatalogPanel";
import { isIncomingB2bForOrg } from "@/lib/b2b/b2b-counterparty-attention";
import { facadePortalB2b, facadePortalContracts, facadePortalEngagements } from "@/content/facade";

export type OrgB2bAgreementRow = {
  id: string;
  title: string;
  status: string;
  reference: string;
  authorOrgId: string;
  counterpartyOrgId: string;
  counterpartySharedAt: Date | null;
  authorOrg: { displayName: string };
  counterpartyOrg: { displayName: string };
  updatedAt: Date;
};

export function OrgB2bPartnersPanel({
  orgId,
  orgDisplayName,
  agreements,
  approvedOfferingCount = 0,
  partnershipActivityLogs = [],
}: {
  orgId: string;
  orgDisplayName: string;
  agreements: OrgB2bAgreementRow[];
  approvedOfferingCount?: number;
  partnershipActivityLogs?: { id: string; summary: string; createdAt: string }[];
}) {
  const incoming = agreements.filter((a) =>
    isIncomingB2bForOrg({
      orgId,
      authorOrgId: a.authorOrgId,
      counterpartyOrgId: a.counterpartyOrgId,
      status: a.status,
      counterpartySharedAt: a.counterpartySharedAt,
    }),
  );
  const other = agreements.filter((a) => !incoming.includes(a));

  return (
    <div className="portal-card space-y-4 p-4">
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
      {incoming.length > 0 ? (
        <section className="rounded border border-[color-mix(in_srgb,var(--scorp-gold)_25%,var(--scorp-border))] p-4">
          <h3 className="text-sm font-medium text-[var(--scorp-gold)]">
            {facadePortalB2b.incomingProposalsTitle}
          </h3>
          <p className="mt-1 text-xs text-[var(--scorp-muted)]">{facadePortalB2b.incomingProposalsLead}</p>
          <ul className="mt-3 divide-y divide-[var(--scorp-border)] text-sm">
            {incoming.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div>
                  <p className="text-white">{a.title}</p>
                  <p className="text-xs text-[var(--scorp-muted)]">
                    De {a.authorOrg.displayName} · {a.reference} · {a.status}
                  </p>
                </div>
                <Link href={`/portal/conventions/${a.id}`} className="scorp-link text-xs">
                  {facadePortalB2b.incomingProposalCta}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {other.length === 0 && incoming.length === 0 ? (
        <div className="space-y-2 text-sm text-[var(--scorp-muted)]">
          <p>{facadePortalB2b.emptyList}</p>
          {approvedOfferingCount > 0 ? (
            <p className="text-xs text-[var(--scorp-gold)]/90">{facadePortalB2b.emptyListApprovedCatalogHint}</p>
          ) : null}
        </div>
      ) : other.length > 0 ? (
        <ul className="divide-y divide-[var(--scorp-border)] text-sm">
          {other.map((a) => {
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
      ) : null}
      {partnershipActivityLogs.length > 0 ? (
        <section className="border-t border-[var(--scorp-border)] pt-4">
          <h3 className="text-xs font-medium uppercase tracking-wider text-[var(--scorp-muted)]">
            Activité partenariats
          </h3>
          <ul className="mt-2 space-y-2 text-sm">
            {partnershipActivityLogs.map((l) => (
              <li key={l.id} className="text-[var(--scorp-muted)]">
                {l.summary}
                <span className="mt-0.5 block text-[10px] opacity-80">
                  {new Date(l.createdAt).toLocaleString("fr-FR")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <p className="text-xs text-[var(--scorp-muted)]">
        Structure courante : {orgDisplayName}. Les mandats avec le cabinet sont dans l&apos;onglet Mandats cabinet.
      </p>
    </div>
  );
}