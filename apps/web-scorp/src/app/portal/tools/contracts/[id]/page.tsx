import { notFound } from "next/navigation";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { requireContractsPortalUser } from "@/lib/contracts/session-guard";
import { canDeleteContract, canReadContract, canReopenContract } from "@/lib/contracts/access";
import { clauseCatalogForApi } from "@/lib/contracts/clause-registry";
import {
  publicContractFicheStackedUrl,
  publicContractPdfUrl,
  publicContractSharePageUrl,
  publicContractFullStackedUrl,
  publicContractSheetPageUrl,
  publicContractSheetPageUrls,
} from "@/lib/contracts/contract-render-storage";
import { payloadFromJson } from "@/lib/contracts/contract-db";
import { ContractEditor } from "@/components/portal/contracts/ContractEditor";
import { listClauses, loadCompensationPoliciesFile, loadContractTheme } from "@/lib/contracts/content-loader";
import { areDeliverablesStale } from "@/lib/contracts/deliverables-epoch";
import { isEmployeeInviteActive } from "@/lib/contracts/employee-invite";
import { publicEmployeeInviteCompleteUrl } from "@/lib/contracts/contract-render-storage";
import { lookupSector } from "@/lib/contracts/grille";
import { printerUrlFromHostedAssetId } from "@/lib/exports/deliverable-links";
import { hasMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";

type Props = { params: Promise<{ id: string }> };

export default async function ContractDetailPage({ params }: Props) {
  const { user } = await requireContractsPortalUser();
  const { id } = await params;
  const contract = await scorpDb.employmentContract.findUnique({ where: { id } });
  if (!contract || !(await canReadContract(user, contract))) notFound();

  const sector = lookupSector(contract.sectorId);
  const grades =
    sector?.grades.map((g) => ({
      gradeId: g.gradeId,
      labelFr: g.labelFr,
      weeklyAmount: g.weeklyAmount,
      defaultJobTitle: g.defaultJobTitle,
    })) ?? [];

  const payload = payloadFromJson(contract.payloadJson);
  const allClauses = listClauses();
  const clauses = allClauses.filter((c) => !c.id.startsWith("participation_")).map((c) => ({
    id: c.id,
    label: c.label,
    required: c.required,
    when: c.when,
  }));
  const clauseCatalog = clauseCatalogForApi();
  const canDelete = await canDeleteContract(user, contract);
  const deleteConfirmLabel = contract.employeeDisplayName || payload.employee.fullName || contract.id.slice(-6);
  const participationClauses = allClauses
    .filter((c) => c.id.startsWith("participation_"))
    .map((c) => ({ id: c.id, label: c.label }));
  const baseRatioOfMax = loadCompensationPoliciesFile().defaultBaseRatioOfMax;
  const canReopen = await canReopenContract(user, contract);
  const theme = loadContractTheme();
  const deliverablesStale = areDeliverablesStale({
    status: contract.status,
    pdfUpdatedAt: contract.pdfUpdatedAt,
    sheetUpdatedAt: contract.sheetUpdatedAt,
  });
  const inviteActive =
    contract.employeeInviteToken &&
    isEmployeeInviteActive(contract.employeeInviteExpiresAt);
  const employeeInviteUrl = inviteActive
    ? publicEmployeeInviteCompleteUrl(contract.employeeInviteToken!)
    : null;

  const publicFicheUrl = publicContractFicheStackedUrl(contract.id);
  const publicFullUrl = publicContractFullStackedUrl(contract.id);
  const printerFicheUrl =
    contract.status === "FINAL" && contract.hostedAssetIdFiche
      ? printerUrlFromHostedAssetId(contract.hostedAssetIdFiche)
      : null;
  const printerFullUrl =
    contract.status === "FINAL" && contract.hostedAssetIdFull
      ? printerUrlFromHostedAssetId(contract.hostedAssetIdFull)
      : null;

  return (
    <PortalPageFrame
      title={contract.employeeDisplayName || payload.employee.fullName || "Sans nom"}
      kicker="CDI"
    >
      <ContractEditor
        contractId={contract.id}
        initialPayload={payload}
        sectorId={contract.sectorId}
        sectorLabelFr={sector?.labelFr ?? contract.sectorId}
        grade={contract.grade}
        status={contract.status}
        employerKind={contract.employerKind}
        grades={grades}
        clauses={clauses}
        clauseCatalog={clauseCatalog}
        canDelete={canDelete}
        deleteConfirmLabel={deleteConfirmLabel}
        participationClauses={participationClauses}
        baseRatioOfMax={baseRatioOfMax}
        canFinalizeExecutive={hasMinRole(user.siteRole, SiteRole.MANAGER)}
        isManagerPlus={hasMinRole(user.siteRole, SiteRole.MANAGER)}
        canReopen={canReopen}
        publicSheetUrl={publicContractSheetPageUrl(contract.id, 1, undefined, "fiche")}
        publicFicheUrl={publicFicheUrl}
        publicFullUrl={publicFullUrl}
        printerFicheUrl={printerFicheUrl}
        printerFullUrl={printerFullUrl}
        publicShareUrl={publicContractSharePageUrl(contract.id)}
        publicPdfUrl={publicContractPdfUrl(contract.id)}
        publicPageUrls={publicContractSheetPageUrls(
          contract.id,
          contract.sheetFichePageCount ?? 0,
          undefined,
          "fiche",
        )}
        publicFullPageUrls={publicContractSheetPageUrls(
          contract.id,
          contract.sheetFullPageCount ?? contract.sheetPageCount ?? 0,
          undefined,
          "full",
        )}
        sheetUpdatedAt={contract.sheetUpdatedAt?.toISOString() ?? null}
        pdfUpdatedAt={contract.pdfUpdatedAt?.toISOString() ?? null}
        deliverablesEpoch={theme.deliverablesEpoch ?? null}
        deliverablesStale={deliverablesStale}
        sheetPageCount={contract.sheetFullPageCount ?? contract.sheetPageCount ?? 0}
        fichePageCount={contract.sheetFichePageCount ?? 0}
        sheetRasterStatus={contract.sheetRasterStatus}
        employeeInviteUrl={employeeInviteUrl}
        employeeInviteExpiresAt={contract.employeeInviteExpiresAt?.toISOString() ?? null}
        employeeInviteSubmittedAt={contract.employeeInviteSubmittedAt?.toISOString() ?? null}
      />
    </PortalPageFrame>
  );
}