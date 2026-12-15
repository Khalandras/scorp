import { notFound } from "next/navigation";
import { Suspense } from "react";
import { InviteWelcomeBanner } from "@/components/portal/InviteWelcomeBanner";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { B2bAgreementFormBuilder } from "@/components/portal/b2b/B2bAgreementFormBuilder";
import { requireContractsPortalUser } from "@/lib/contracts/session-guard";
import { isContractsStaff } from "@/lib/contracts/access";
import { canViewInterOrgAgreementAsync, isB2bCounterpartyViewerAsync } from "@/lib/b2b/b2b-access";
import { resolveB2bParams } from "@/lib/contracts/b2b/b2b-agreement-registry";
import { safeListSectorsForB2b } from "@/lib/b2b/safe-list-sectors-for-b2b";
import Link from "next/link";
import { facadePortalB2b } from "@/content/facade";
import { printerUrlFromHostedAssetId } from "@/lib/exports/deliverable-links";
import { scorpDb } from "@khalandras/db-scorp";
import type { SelectedOfferingLine } from "@/lib/b2b/b2b-org-prefill";
import type { B2bCustomArticle } from "@/lib/b2b/b2b-line-types";

export default async function ConventionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ reselectB?: string }>;
}) {
  const { user } = await requireContractsPortalUser();
  const { id } = await params;
  const { reselectB } = await searchParams;

  const row = await scorpDb.interOrgAgreement.findUnique({
    where: { id },
    include: {
      authorOrg: {
        select: {
          id: true,
          displayName: true,
          legalName: true,
          ownerUserId: true,
          createdByUserId: true,
          status: true,
          defaultSectorId: true,
        },
      },
      counterpartyOrg: {
        select: {
          id: true,
          displayName: true,
          legalName: true,
          ownerUserId: true,
          createdByUserId: true,
          status: true,
        },
      },
      payerOrg: { select: { id: true, displayName: true, legalName: true } },
    },
  });
  if (!row) notFound();
  if (!(await canViewInterOrgAgreementAsync(user, row, row.authorOrg, row.counterpartyOrg))) notFound();
  const counterpartyViewer = await isB2bCounterpartyViewerAsync(
    user,
    row,
    row.authorOrg,
    row.counterpartyOrg,
  );

  const paramsResolved = resolveB2bParams(row.templateId, row.paramsJson as Record<string, unknown>);
  const sectors = safeListSectorsForB2b();

  const initial = {
    id: row.id,
    status: row.status,
    title: row.title,
    updatedAt: row.updatedAt.toISOString(),
    counterpartySharedAt: row.counterpartySharedAt?.toISOString() ?? null,
    authorOrgId: row.authorOrgId,
    counterpartyOrgId: row.counterpartyOrgId,
    payerOrgId: row.payerOrgId,
    sectorId: row.sectorId,
    params: paramsResolved as Record<string, unknown>,
    selectedOfferings: row.selectedOfferingsJson as SelectedOfferingLine[],
    customArticlesJson: row.customArticlesJson as B2bCustomArticle[],
    activationMode: row.activationMode,
    cabinetVisaPolicy: row.cabinetVisaPolicy,
    cabinetVisaStatus: row.cabinetVisaStatus,
    sheetPageCount: row.sheetPageCount,
    printerUrl:
      row.status === "ACTIVE" && row.hostedAssetIdFull
        ? printerUrlFromHostedAssetId(row.hostedAssetIdFull)
        : null,
    authorOrg: row.authorOrg,
    counterpartyOrg: row.counterpartyOrg,
    payerOrg: row.payerOrg,
  };

  const orgName = row.authorOrg.legalName || row.authorOrg.displayName;

  return (
    <PortalPageFrame title={row.title} kicker={facadePortalB2b.detailKicker}>
      <Suspense fallback={null}>
        <InviteWelcomeBanner
          welcomeKey="b2b"
          message={facadePortalB2b.signerWelcome}
          dismissLabel={facadePortalB2b.signerWelcomeDismiss}
        />
      </Suspense>
      <Link href="/portal/conventions" className="scorp-link text-xs text-[var(--scorp-muted)]">
        ← {facadePortalB2b.backToList}
      </Link>
      <p className="mt-3 text-xs text-[var(--scorp-muted)]">
        <Link href="/portal/tools/engagements" className="scorp-link">
          {facadePortalB2b.linkToAtelier}
        </Link>
      </p>
      <div className="mt-6">
        <B2bAgreementFormBuilder
          agreementId={row.id}
          authorOrgId={row.authorOrgId}
          authorOrgName={orgName}
          authorDefaultSectorId={row.authorOrg.defaultSectorId}
          sectors={sectors}
          initial={initial}
          reselectPartyB={reselectB === "1"}
          showStaffPreview={isContractsStaff(user)}
          counterpartyViewer={counterpartyViewer}
        />
      </div>
    </PortalPageFrame>
  );
}