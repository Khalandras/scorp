import { EngagementFormBuilder } from "@/components/portal/engagements/EngagementFormBuilder";
import { EngagementMandateWizardShell } from "@/components/portal/engagements/EngagementMandateWizardShell";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { catalogForApi, resolveEngagementParams } from "@/lib/contracts/engagements/engagement-registry";
import { canDeleteEngagement, canEditEngagement } from "@/lib/engagements/engagement-access";
import { requireUser, hasMinRole } from "@/lib/session";
import { SignatureFontFaces } from "@/components/portal/SignatureFontFaces";
import { loadSignatureFontCatalog, pickSignatureFonts } from "@/lib/contracts/signature-fonts";
import {
  publicEngagementSharePageUrl,
  publicEngagementMandatJpegUrl,
} from "@/lib/contracts/engagements/engagement-render-storage";
import { publicHostedEngagementJpegUrl, syncEngagementHostedJpegAsset } from "@/lib/engagements/engagement-hosted-jpeg";
import { ClientEngagementStatus, scorpDb, SiteRole } from "@khalandras/db-scorp";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function EngagementEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireUser();
  const cabinetOfficialSignature = user.profile
    ? {
        text:
          user.profile.signatureText?.trim() ||
          user.profile.displayName?.trim() ||
          "",
        font: user.profile.signatureFont?.trim() || "Caveat",
        title: user.profile.signatureTitle?.trim() || "",
      }
    : null;
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT) && !user.khandralasModerator && !user.isCeo) {
    notFound();
  }

  const { id } = await params;
  const row = await scorpDb.clientEngagement.findUnique({
    where: { id },
    include: {
      matter: { select: { id: true, number: true, title: true } },
      organization: {
        select: {
          id: true,
          displayName: true,
          legalName: true,
          representativeName: true,
          defaultSectorId: true,
        },
      },
    },
  });
  if (!row || !canEditEngagement(user, row)) notFound();

  let hostedAssetId = row.hostedAssetId;
  if (!hostedAssetId) {
    const lastRev = await scorpDb.clientEngagementRevision.findFirst({
      where: { engagementId: row.id },
      orderBy: { version: "desc" },
      select: { version: true },
    });
    if (lastRev) {
      const synced = await syncEngagementHostedJpegAsset(row.id, user.id);
      hostedAssetId = synced?.hostedAssetId ?? null;
    }
  }

  const catalog = catalogForApi();
  const template = catalog.templates.find((t) => t.id === row.templateId);
  if (!template) notFound();

  const paramsResolved = resolveEngagementParams(
    row.templateId,
    row.paramsJson as Record<string, unknown>,
  ) as Record<string, unknown>;
  if (!paramsResolved.clientSignatureFont) {
    paramsResolved.clientSignatureFont = pickSignatureFonts(row.id).employee;
  }
  const signatureFonts = loadSignatureFontCatalog();

  const showStaffOrgLink =
    hasMinRole(user.siteRole, SiteRole.ASSISTANT) || user.khandralasModerator || user.isCeo;
  const canDelete = await canDeleteEngagement(user, row);

  const dossierMandatsHref = row.organizationId
    ? `/portal/tools/contracts/org/${encodeURIComponent(row.organizationId)}?tab=mandats`
    : null;

  return (
    <PortalPageFrame title={row.title} kicker="Mandat cabinet">
      <Link
        href={dossierMandatsHref ?? "/portal/tools/contracts?tab=unassigned"}
        className="text-xs text-[var(--scorp-muted)] underline"
      >
        {dossierMandatsHref ? "Retour au dossier · Mandats cabinet" : "Mandats clients"}
      </Link>
      <SignatureFontFaces />
      <div
        className={
          row.templateId === "enterprise_mandate"
            ? "portal-doc-preview-context--wizard mt-4"
            : "mt-4"
        }
      >
        {row.templateId === "enterprise_mandate" ? (
          <EngagementMandateWizardShell
            organizationId={row.organizationId}
            engagementId={row.id}
            status={row.status}
          >
            <EngagementFormBuilder
              engagementId={row.id}
          templateId={row.templateId}
          initialStatus={row.status}
          initialHostedPublicUrl={hostedAssetId ? publicHostedEngagementJpegUrl(hostedAssetId) : null}
          initialSharePageUrl={
            row.status === ClientEngagementStatus.FINAL ? publicEngagementSharePageUrl(row.id) : null
          }
          initialPrinterUrl={hostedAssetId ? publicHostedEngagementJpegUrl(hostedAssetId) : null}
          initialPublicMandatJpegUrl={
            row.status === ClientEngagementStatus.FINAL ? publicEngagementMandatJpegUrl(row.id) : null
          }
          initialUpdatedAt={row.updatedAt.toISOString()}
          initialMatterId={row.matterId}
          initialMatterLabel={
            row.matter ? `${row.matter.number} · ${row.matter.title}` : null
          }
          initialParams={paramsResolved}
          signatureFonts={signatureFonts}
          cabinetOfficialSignature={cabinetOfficialSignature}
          catalogPacks={catalog.packs}
          templateMeta={template}
          fieldDefs={catalog.fieldDefs}
          moduleKeys={template.moduleKeys}
          moduleDefs={catalog.moduleDefs}
          organization={row.organization}
          isOrphan={!row.organizationId}
          showStaffOrgLink={showStaffOrgLink}
          canDelete={canDelete}
          deleteConfirmLabel={row.title}
          deleteRedirectHref={
            dossierMandatsHref ?? "/portal/tools/contracts?tab=unassigned"
          }
            />
          </EngagementMandateWizardShell>
        ) : (
          <EngagementFormBuilder
            engagementId={row.id}
            templateId={row.templateId}
            initialStatus={row.status}
            initialHostedPublicUrl={hostedAssetId ? publicHostedEngagementJpegUrl(hostedAssetId) : null}
            initialSharePageUrl={
              row.status === ClientEngagementStatus.FINAL ? publicEngagementSharePageUrl(row.id) : null
            }
            initialPrinterUrl={hostedAssetId ? publicHostedEngagementJpegUrl(hostedAssetId) : null}
            initialPublicMandatJpegUrl={
              row.status === ClientEngagementStatus.FINAL ? publicEngagementMandatJpegUrl(row.id) : null
            }
            initialUpdatedAt={row.updatedAt.toISOString()}
            initialMatterId={row.matterId}
            initialMatterLabel={
              row.matter ? `${row.matter.number} · ${row.matter.title}` : null
            }
            initialParams={paramsResolved}
            signatureFonts={signatureFonts}
            cabinetOfficialSignature={cabinetOfficialSignature}
            catalogPacks={catalog.packs}
            templateMeta={template}
            fieldDefs={catalog.fieldDefs}
            moduleKeys={template.moduleKeys}
            moduleDefs={catalog.moduleDefs}
            organization={row.organization}
            isOrphan={!row.organizationId}
            showStaffOrgLink={showStaffOrgLink}
            canDelete={canDelete}
            deleteConfirmLabel={row.title}
            deleteRedirectHref={
              dossierMandatsHref ?? "/portal/tools/contracts?tab=unassigned"
            }
          />
        )}
      </div>
    </PortalPageFrame>
  );
}