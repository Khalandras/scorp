import Link from "next/link";
import { LegalActFormBuilder } from "@/components/portal/legal-acts/LegalActFormBuilder";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { facadePortalLegalActs } from "@/content/facade";
import { canAccessProcedureAct } from "@/lib/legal-acts/procedure-act-access";
import { loadLegalActCatalog, getLegalActTemplate } from "@/lib/legal-acts/legal-act-registry";
import { loadSignatureFontCatalog } from "@/lib/contracts/signature-fonts";
import { buildFontFaceCss } from "@/lib/contracts/contract-signature-html";
import { buildLegalBasisBlock } from "@/lib/legal-acts/legal-act-legal-basis";
import { isClientOriginAct } from "@/lib/legal-acts/client-act-state";
import { hasFreeSender, resolveSenderMode } from "@/lib/legal-acts/legal-act-sender";
import { mergeLegalActParams } from "@/lib/legal-acts/legal-act-params";
import type { ProcedureActParams } from "@/lib/legal-acts/legal-act-expand";
import { enrichParamsWithActContext, loadLegalActRenderBlocks } from "@/lib/legal-acts/legal-act-render";
import { matterAttorneySignatureSection } from "@/lib/matters/matter-jpeg-export";
import { requireUser, hasMinRole } from "@/lib/session";
import { ProcedureActStatus, scorpDb, SiteRole } from "@khalandras/db-scorp";
import { notFound } from "next/navigation";

export default async function LegalActEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT) && !user.khandralasModerator && !user.isCeo) {
    notFound();
  }

  const { id } = await params;
  const row = await scorpDb.procedureAct.findUnique({
    where: { id },
    include: {
      matter: { select: { id: true, number: true, title: true } },
    },
  });
  if (!row || !(await canAccessProcedureAct(user, row))) notFound();

  let template;
  try {
    template = getLegalActTemplate(row.templateKey);
  } catch {
    notFound();
  }

  const catalog = loadLegalActCatalog();
  let initialParams = mergeLegalActParams(
    row.templateKey,
    row.paramsJson as Record<string, unknown>,
  ) as ProcedureActParams;
  initialParams = enrichParamsWithActContext(initialParams, row);
  if (row.recipientLabel) initialParams.recipientLabel = row.recipientLabel;

  const today = new Date().toISOString().slice(0, 10);
  const attorneyDisplay =
    user.profile?.displayName?.trim() ||
    user.discordUsername?.trim() ||
    "Cabinet S·CORP.";
  if (!String(initialParams.actDate ?? "").trim()) initialParams.actDate = today;
  if (!String(initialParams.attorneyName ?? "").trim()) initialParams.attorneyName = attorneyDisplay;
  if (hasFreeSender(row.templateKey)) initialParams.senderMode = resolveSenderMode(initialParams);
  const clientName = String(initialParams.clientDisplayName ?? "").trim();
  if (clientName && !String(initialParams.clientSignatoryName ?? "").trim()) {
    initialParams.clientSignatoryName = clientName;
  }

  const renderBlocks = loadLegalActRenderBlocks(row.templateKey);
  const attorneySignatureHtml = await matterAttorneySignatureSection(user.id);
  const initialLegalBasisHtml = buildLegalBasisBlock(row.templateKey, initialParams);
  const modules = initialParams.modules ?? {};
  const fontFamilies: string[] = [];
  if (modules.client_signature || modules.double_signature) {
    fontFamilies.push(String(initialParams.clientSignatureFont ?? "Caveat"));
  }
  const fontFaceCss = buildFontFaceCss({ signatureFamilies: fontFamilies.length ? fontFamilies : undefined });

  return (
    <PortalPageFrame title={template.title} kicker={facadePortalLegalActs.hubKicker} subtitle={row.title}>
      <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--scorp-muted)]">
        <Link href="/portal/tools/legal-acts" className="scorp-link">
          {facadePortalLegalActs.hubTitle}
        </Link>
        {row.matter ? (
          <Link href={`/portal/matters/${row.matter.id}`} className="scorp-link">
            {row.matter.number} · {row.matter.title}
          </Link>
        ) : null}
      </div>
      <div className="mt-4">
        <LegalActFormBuilder
          actId={row.id}
          templateKey={row.templateKey}
          actTemplate={{ id: template.id, documentTitle: template.documentTitle }}
          renderBlocks={renderBlocks}
          attorneySignatureHtml={attorneySignatureHtml}
          initialLegalBasisHtml={initialLegalBasisHtml}
          fontFaceCss={fontFaceCss}
          templateTitle={template.title}
          summary={template.summary}
          guidanceTip={template.guidanceTip}
          articleBadges={template.articleBadges}
          initialParams={initialParams}
          initialTitle={row.title}
          initialRecipient={row.recipientLabel}
          initialMatterId={row.matterId}
          initialMatterLabel={
            row.matter ? `${row.matter.number} · ${row.matter.title}` : null
          }
          fieldDefs={catalog.fieldDefs}
          fieldGroups={template.fieldGroups}
          moduleKeys={template.moduleKeys}
          moduleDefs={catalog.moduleDefs ?? {}}
          signatureFonts={loadSignatureFontCatalog()}
          clientSubmission={isClientOriginAct(row)}
          isDraftPreview={row.status !== ProcedureActStatus.FINAL}
        />
      </div>
    </PortalPageFrame>
  );
}