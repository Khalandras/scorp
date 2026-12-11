import Link from "next/link";
import { LegalActFormBuilder } from "@/components/portal/legal-acts/LegalActFormBuilder";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { facadePortalLegalActs } from "@/content/facade";
import { canAccessProcedureAct } from "@/lib/legal-acts/procedure-act-access";
import { loadLegalActCatalog, getLegalActTemplate } from "@/lib/legal-acts/legal-act-registry";
import { loadSignatureFontCatalog } from "@/lib/contracts/signature-fonts";
import { mergeLegalActParams } from "@/lib/legal-acts/legal-act-params";
import type { ProcedureActParams } from "@/lib/legal-acts/legal-act-expand";
import { requireUser, hasMinRole } from "@/lib/session";
import { scorpDb, SiteRole } from "@khalandras/db-scorp";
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
  const initialParams = mergeLegalActParams(
    row.templateKey,
    row.paramsJson as Record<string, unknown>,
  ) as ProcedureActParams;

  return (
    <PortalPageFrame title={row.title} kicker={facadePortalLegalActs.hubKicker}>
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
        />
      </div>
    </PortalPageFrame>
  );
}