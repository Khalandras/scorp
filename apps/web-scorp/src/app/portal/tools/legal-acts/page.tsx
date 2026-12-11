import Link from "next/link";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { facadePortalLegalActs } from "@/content/facade";
import { loadLegalActCatalog, listLegalActTemplates, listTemplatesByPhase } from "@/lib/legal-acts/legal-act-registry";
import { buildProcedureActListWhere } from "@/lib/legal-acts/procedure-act-list-where";
import { requireUser, hasMinRole } from "@/lib/session";
import { scorpDb, SiteRole } from "@khalandras/db-scorp";
import { notFound } from "next/navigation";

const PHASES = ["client_faits", "urgence_parquet", "juge_audience", "voies_constitutionnelles"] as const;

export default async function LegalActsHubPage({
  searchParams,
}: {
  searchParams: Promise<{ matterId?: string }>;
}) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT) && !user.khandralasModerator && !user.isCeo) {
    notFound();
  }

  const sp = await searchParams;
  const matterId = sp.matterId?.trim() || undefined;

  const catalog = loadLegalActCatalog();
  const phaseLabels = catalog.phaseLabels ?? {};

  const [unassigned, recent] = await Promise.all([
    scorpDb.procedureAct.findMany({
      where: buildProcedureActListWhere(user, { unassigned: true }),
      orderBy: { updatedAt: "desc" },
      take: 20,
      select: { id: true, title: true, templateKey: true, status: true, updatedAt: true },
    }),
    scorpDb.procedureAct.findMany({
      where: buildProcedureActListWhere(user, matterId ? { matterId } : {}),
      orderBy: { updatedAt: "desc" },
      take: 15,
      select: { id: true, title: true, templateKey: true, status: true, matterId: true, updatedAt: true },
    }),
  ]);

  return (
    <PortalPageFrame title={facadePortalLegalActs.hubTitle} kicker={facadePortalLegalActs.hubKicker}>
      <p className="text-sm text-[var(--scorp-muted)]">{facadePortalLegalActs.hubLead}</p>

      {PHASES.map((phase) => (
        <section key={phase} className="mt-8">
          <h2 className="text-lg text-[var(--scorp-gold)]">{phaseLabels[phase] ?? phase}</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {listTemplatesByPhase(phase).map((t) => (
              <li key={t.id}>
                <Link
                  href={`/portal/tools/legal-acts/new?templateKey=${encodeURIComponent(t.id)}`}
                  className="block rounded border border-[var(--scorp-border)] p-3 text-sm hover:border-[var(--scorp-gold)]"
                >
                  <span className="text-white">{t.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="mt-10">
        <h2 className="text-lg text-[var(--scorp-gold)]">{facadePortalLegalActs.underElbow}</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {unassigned.length === 0 ? (
            <li className="text-[var(--scorp-muted)]">Aucun acte sans affaire.</li>
          ) : (
            unassigned.map((a) => (
              <li key={a.id}>
                <Link href={`/portal/tools/legal-acts/${a.id}`} className="scorp-link">
                  {a.title} · {a.status}
                </Link>
              </li>
            ))
          )}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-lg text-[var(--scorp-gold)]">{facadePortalLegalActs.recentActs}</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {recent.map((a) => (
            <li key={a.id}>
              <Link href={`/portal/tools/legal-acts/${a.id}`} className="scorp-link">
                {a.title}
                {a.matterId ? " · dossier lié" : ""}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </PortalPageFrame>
  );
}