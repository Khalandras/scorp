import Link from "next/link";
import { facadePortalLegalActs } from "@/content/facade";
import { buildProcedureActListWhere } from "@/lib/legal-acts/procedure-act-list-where";
import { MatterLegalActTemplateMenu } from "@/components/portal/legal-acts/MatterLegalActTemplateMenu";
import { getLegalActTemplate, listLegalActTemplates } from "@/lib/legal-acts/legal-act-registry";
import type { MatterAccessUser } from "@/lib/matter-access";
import { scorpDb } from "@khalandras/db-scorp";

type Props = {
  matterId: string;
  user: MatterAccessUser;
  compact?: boolean;
};

export async function MatterProcedureActsPanel({ matterId, user, compact = false }: Props) {
  const rows = await scorpDb.procedureAct.findMany({
    where: buildProcedureActListWhere(user, { matterId }),
    orderBy: { updatedAt: "desc" },
    take: compact ? 5 : 40,
    select: {
      id: true,
      title: true,
      status: true,
      templateKey: true,
      sheetPageCount: true,
      updatedAt: true,
    },
  });

  const atelierHref = `/portal/tools/legal-acts`;
  const templateItems = listLegalActTemplates().map((t) => ({ id: t.id, title: t.title }));

  return (
    <section className="portal-card space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-white">{facadePortalLegalActs.matterPanelTitle}</h2>
        <div className="flex flex-wrap gap-3 text-xs">
          <MatterLegalActTemplateMenu
            matterId={matterId}
            templates={templateItems}
            label={`+ ${facadePortalLegalActs.matterWriteAct}`}
          />
          {!compact ? (
            <Link href={atelierHref} className="text-[var(--scorp-muted)] underline hover:text-[var(--scorp-gold)]">
              {facadePortalLegalActs.openAtelier}
            </Link>
          ) : null}
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="text-xs text-[var(--scorp-muted)]">Aucun acte rattaché à cette affaire.</p>
      ) : null}
      <ul className="divide-y divide-[var(--scorp-border)] text-sm">
        {rows.map((a) => {
          let templateTitle = a.templateKey;
          try {
            templateTitle = getLegalActTemplate(a.templateKey).title;
          } catch {
            /* keep key */
          }
          return (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div>
                <Link href={`/portal/tools/legal-acts/${a.id}`} className="text-white hover:underline">
                  {a.title}
                </Link>
                <p className="text-xs text-[var(--scorp-muted)]">
                  {templateTitle} · {a.status}
                  {a.sheetPageCount > 0
                    ? a.sheetPageCount === 1
                      ? " · document JPEG"
                      : ` · ${a.sheetPageCount} planches`
                    : ""}
                </p>
              </div>
              {a.sheetPageCount > 0 ? (
                <a
                  href={`/api/portal/legal-acts/${a.id}/pages/1/jpeg`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-[var(--scorp-gold)] underline"
                >
                  JPEG
                </a>
              ) : null}
            </li>
          );
        })}
      </ul>
      {compact && rows.length > 0 ? (
        <Link href={`/portal/matters/${matterId}?tab=overview`} className="text-xs text-[var(--scorp-muted)] underline">
          Voir tous dans la vue d&apos;ensemble
        </Link>
      ) : null}
    </section>
  );
}