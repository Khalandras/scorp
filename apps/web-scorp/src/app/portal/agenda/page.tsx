import Link from "next/link";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { buildMatterListWhere } from "@/lib/matter-list-query";
import { loadClientOrgContext } from "@/lib/org/client-org-context";
import { requireMinRole } from "@/lib/session";
import {
  EngagementInstallmentStatus,
  MatterStatus,
  SiteRole,
  scorpDb,
} from "@khalandras/db-scorp";

export default async function PortalAgendaPage() {
  const { user } = await requireMinRole(SiteRole.ASSISTANT);
  const orgContext = await loadClientOrgContext(user.id);
  const matterWhere = buildMatterListWhere(user, { assigned: "all" }, orgContext);
  const now = new Date();
  const horizon = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  const [tasks, deadlines, installments] = await Promise.all([
    scorpDb.matterTask.findMany({
      where: {
        completedAt: null,
        matter: matterWhere,
        OR: [{ dueAt: null }, { dueAt: { lte: horizon } }],
      },
      orderBy: [{ dueAt: "asc" }, { createdAt: "desc" }],
      take: 40,
      include: { matter: { select: { id: true, number: true, title: true } } },
    }),
    scorpDb.matter.findMany({
      where: {
        AND: [matterWhere, { status: MatterStatus.OPEN }, { nextDeadlineAt: { lte: horizon } }],
      },
      orderBy: { nextDeadlineAt: "asc" },
      take: 30,
      select: { id: true, number: true, title: true, nextDeadlineAt: true },
    }),
    scorpDb.engagementInstallment.findMany({
      where: {
        status: { in: [EngagementInstallmentStatus.DUE, EngagementInstallmentStatus.OVERDUE] },
        OR: [{ dueAt: null }, { dueAt: { lte: horizon } }],
      },
      orderBy: [{ dueAt: "asc" }],
      take: 25,
      include: { engagement: { select: { id: true, title: true } } },
    }),
  ]);

  return (
    <PortalPageFrame title="Agenda cabinet" kicker="Cabinet" headingLayout="inline">
      <div className="grid gap-4 lg:grid-cols-3">
      <section className="portal-card portal-card--holo p-4">
        <h2 className="text-sm text-[var(--scorp-gold)]">Tâches dossier</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {tasks.map((t) => (
            <li key={t.id}>
              <Link href={`/portal/matters/${t.matterId}`} className="scorp-link">
                {t.matter.number}
              </Link>{" "}
              · {t.title}
              {t.dueAt ? ` · ${t.dueAt.toLocaleDateString("fr-FR")}` : ""}
            </li>
          ))}
          {tasks.length === 0 ? <li className="text-[var(--scorp-muted)]">Rien de planifié.</li> : null}
        </ul>
      </section>
      <section className="portal-card portal-card--holo p-4">
        <h2 className="text-sm text-[var(--scorp-gold)]">Échéances affaires</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {deadlines.map((m) => (
            <li key={m.id}>
              <Link href={`/portal/matters/${m.id}`} className="scorp-link">
                {m.number}
              </Link>{" "}
              · {m.title}{" "}
              {m.nextDeadlineAt ? m.nextDeadlineAt.toLocaleDateString("fr-FR") : ""}
            </li>
          ))}
        </ul>
      </section>
      <section className="portal-card portal-card--holo p-4">
        <h2 className="text-sm text-[var(--scorp-gold)]">Honoraires · échéances mandats</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {installments.map((i) => (
            <li key={i.id}>
              {i.engagement.title} · {i.label}
              {i.dueAt ? ` · ${i.dueAt.toLocaleDateString("fr-FR")}` : ""}
            </li>
          ))}
        </ul>
      </section>
      </div>
    </PortalPageFrame>
  );
}