import Link from "next/link";
import {
  AdminB2bAgreementsPanel,
  type AdminB2bAgreementRow,
  type AdminB2bOfferingRow,
} from "@/components/admin/AdminB2bAgreementsPanel";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { facadePortalB2b } from "@/content/facade";
import { requireStaff } from "@/lib/session";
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

  const agreementRows: AdminB2bAgreementRow[] = agreements.map((ag) => {
    const canDecide =
      ag.status === InterOrgAgreementStatus.PENDING_CABINET ||
      (ag.status === InterOrgAgreementStatus.ACTIVE &&
        ag.cabinetVisaStatus === InterOrgCabinetVisaStatus.PENDING);
    return {
      id: ag.id,
      title: ag.title,
      reference: ag.reference,
      status: ag.status,
      cabinetVisaStatus: ag.cabinetVisaStatus,
      submittedToCabinetAt: ag.submittedToCabinetAt?.toISOString() ?? null,
      authorOrgName: ag.authorOrg.legalName || ag.authorOrg.displayName,
      counterpartyOrgName: ag.counterpartyOrg.legalName || ag.counterpartyOrg.displayName,
      payerOrgName: ag.payerOrg.legalName || ag.payerOrg.displayName,
      cabinetDecisionNote: ag.cabinetDecisionNote,
      canDecide,
      sheetPageHref: `/api/portal/b2b/agreements/${ag.id}/pages/1`,
    };
  });

  const offeringRows: AdminB2bOfferingRow[] = pendingOfferings.map((o) => ({
    id: o.id,
    label: o.label,
    description: o.description,
    unitPrice: o.unitPrice.toString(),
    orgName: o.employerOrganization.legalName || o.employerOrganization.displayName,
  }));

  return (
    <PortalPageFrame title={facadePortalB2b.listTitle} kicker="Administration">
      <p className="text-sm text-[var(--scorp-muted)]">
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

      <AdminB2bAgreementsPanel
        mode={showOfferings ? "offerings" : "agreements"}
        agreements={agreementRows}
        offerings={offeringRows}
      />
    </PortalPageFrame>
  );
}