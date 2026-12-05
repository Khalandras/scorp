import Link from "next/link";
import {
  approveB2bCabinetForm,
  approveOrgServiceOfferingForm,
  rejectB2bCabinetForm,
  rejectOrgServiceOfferingForm,
} from "@/app/admin-actions";
import { AdminNav } from "@/components/admin/AdminNav";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { requireStaff } from "@/lib/session";
import { facadePortalB2b } from "@/content/facade";
import {
  InterOrgAgreementStatus,
  InterOrgCabinetVisaStatus,
  OrgServiceOfferingApprovalStatus,
  scorpDb,
} from "@khalandras/db-scorp";

export default async function AdminB2bAgreementsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await requireStaff();
  const { tab } = await searchParams;
  const showHistory = tab === "history";
  const showOfferings = tab === "offerings";

  const [agreements, pendingOfferings] = await Promise.all([
    showOfferings
      ? Promise.resolve([])
      : scorpDb.interOrgAgreement.findMany({
          where: showHistory
            ? {
                NOT: [
                  { status: InterOrgAgreementStatus.PENDING_CABINET },
                  {
                    status: InterOrgAgreementStatus.ACTIVE,
                    cabinetVisaStatus: InterOrgCabinetVisaStatus.PENDING,
                  },
                ],
              }
            : {
                OR: [
                  { status: InterOrgAgreementStatus.PENDING_CABINET },
                  {
                    status: InterOrgAgreementStatus.ACTIVE,
                    cabinetVisaStatus: InterOrgCabinetVisaStatus.PENDING,
                  },
                ],
              },
          include: {
            authorOrg: { select: { displayName: true, legalName: true } },
            counterpartyOrg: { select: { displayName: true, legalName: true } },
            payerOrg: { select: { displayName: true, legalName: true } },
          },
          orderBy: { submittedToCabinetAt: showHistory ? "desc" : "asc" },
          take: showHistory ? 50 : undefined,
        }),
    showOfferings
      ? scorpDb.orgServiceOffering.findMany({
          where: { approvalStatus: OrgServiceOfferingApprovalStatus.PENDING_CABINET },
          include: {
            employerOrganization: { select: { displayName: true, legalName: true } },
          },
          orderBy: { submittedAt: "asc" },
        })
      : Promise.resolve([]),
  ]);

  const agreementsTabActive = !showHistory && !showOfferings;

  return (
    <PortalPageFrame title={facadePortalB2b.listTitle} kicker="Administration">
      <AdminNav />
      <h1 className="text-lg text-white">{facadePortalB2b.adminVisaTitle}</h1>
      <p className="mt-2 text-sm text-[var(--scorp-muted)]">
        Contrôle de validité sans qualité de co-contractant.
      </p>
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <Link
          href="/admin/b2b-agreements"
          className={agreementsTabActive ? "text-[var(--scorp-gold)]" : "text-[var(--scorp-muted)] scorp-link"}
        >
          Conventions en attente
        </Link>
        <span className="text-[var(--scorp-muted)]">/</span>
        <Link
          href="/admin/b2b-agreements?tab=offerings"
          className={showOfferings ? "text-[var(--scorp-gold)]" : "text-[var(--scorp-muted)] scorp-link"}
        >
          {facadePortalB2b.adminOfferingsTab}
        </Link>
        <span className="text-[var(--scorp-muted)]">/</span>
        <Link
          href="/admin/b2b-agreements?tab=history"
          className={showHistory ? "text-[var(--scorp-gold)]" : "text-[var(--scorp-muted)] scorp-link"}
        >
          Historique
        </Link>
      </div>

      {showOfferings ? (
        <ul className="mt-8 space-y-4">
          {pendingOfferings.length === 0 ? (
            <li className="text-sm text-[var(--scorp-muted)]">Aucune offre en attente.</li>
          ) : (
            pendingOfferings.map((o) => (
              <li key={o.id} className="portal-card space-y-2 p-4 text-sm">
                <p className="text-white">{o.label}</p>
                <p className="text-xs text-[var(--scorp-muted)]">
                  {o.employerOrganization.legalName || o.employerOrganization.displayName} · {o.unitPrice} USD
                </p>
                {o.description ? <p className="text-[var(--scorp-muted)]">{o.description}</p> : null}
                <div className="flex flex-wrap gap-4">
                  <form action={approveOrgServiceOfferingForm} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="offeringId" value={o.id} />
                    <input name="resolutionNote" placeholder="Note (optionnel)" className="scorp-field text-sm" />
                    <button type="submit" className="scorp-btn-primary text-sm">
                      Approuver libellé
                    </button>
                  </form>
                  <form action={rejectOrgServiceOfferingForm} className="flex flex-1 flex-wrap items-end gap-2">
                    <input type="hidden" name="offeringId" value={o.id} />
                    <input
                      name="resolutionNote"
                      placeholder="Motif du refus"
                      className="scorp-field min-w-[12rem] flex-1 text-sm"
                    />
                    <button type="submit" className="scorp-btn-secondary text-sm">
                      Refuser
                    </button>
                  </form>
                </div>
              </li>
            ))
          )}
        </ul>
      ) : (
        <ul className="mt-8 space-y-4">
          {agreements.length === 0 ? (
            <li className="text-sm text-[var(--scorp-muted)]">Aucune convention.</li>
          ) : (
            agreements.map((ag) => (
              <li key={ag.id} className="portal-card space-y-3 p-4 text-sm">
                <p className="text-white">{ag.title}</p>
                <p className="text-xs text-[var(--scorp-muted)]">
                  {ag.reference} · {ag.status}
                  {ag.status === InterOrgAgreementStatus.ACTIVE &&
                  ag.cabinetVisaStatus === InterOrgCabinetVisaStatus.PENDING
                    ? " · visa post-activation"
                    : ""}
                  {ag.submittedToCabinetAt
                    ? ` · soumise ${ag.submittedToCabinetAt.toISOString().slice(0, 10)}`
                    : ""}
                </p>
                <p className="text-[var(--scorp-muted)]">
                  {ag.authorOrg.legalName} ↔ {ag.counterpartyOrg.legalName} · payeur {ag.payerOrg.displayName}
                </p>
                <p>
                  <Link href={`/api/portal/b2b/agreements/${ag.id}/preview`} className="scorp-link text-xs">
                    Aperçu document
                  </Link>
                  {" · "}
                  <Link href={`/portal/conventions/${ag.id}`} className="scorp-link text-xs">
                    Fiche portail
                  </Link>
                </p>
                {ag.status === InterOrgAgreementStatus.PENDING_CABINET ||
                (ag.status === InterOrgAgreementStatus.ACTIVE &&
                  ag.cabinetVisaStatus === InterOrgCabinetVisaStatus.PENDING) ? (
                  <div className="flex flex-wrap gap-4">
                    <form action={approveB2bCabinetForm} className="flex flex-wrap items-end gap-2">
                      <input type="hidden" name="agreementId" value={ag.id} />
                      <input name="resolutionNote" placeholder="Note (optionnel)" className="scorp-field text-sm" />
                      <button type="submit" className="scorp-btn-primary text-sm">
                        Valider
                      </button>
                    </form>
                    <form action={rejectB2bCabinetForm} className="flex flex-1 flex-wrap items-end gap-2">
                      <input type="hidden" name="agreementId" value={ag.id} />
                      <input
                        name="resolutionNote"
                        placeholder="Motif du refus"
                        className="scorp-field min-w-[12rem] flex-1 text-sm"
                      />
                      <button type="submit" className="scorp-btn-secondary text-sm">
                        Refuser
                      </button>
                    </form>
                  </div>
                ) : ag.cabinetDecisionNote ? (
                  <p className="text-[var(--scorp-muted)]">{ag.cabinetDecisionNote}</p>
                ) : null}
              </li>
            ))
          )}
        </ul>
      )}
    </PortalPageFrame>
  );
}