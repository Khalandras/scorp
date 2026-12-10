import Link from "next/link";
import { AdminRecentActivity } from "@/components/admin/AdminRecentActivity";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { facadeAdminHosted } from "@/content/facade";
import { loadAdminNavCounts } from "@/lib/admin/load-admin-nav-counts";
import { scorpDb } from "@khalandras/db-scorp";

function kpiCardClass(pending: number) {
  const base = "portal-card portal-card--holo scorp-card-lift block p-5";
  if (pending > 0) {
    return `${base} ring-1 ring-amber-500/30`;
  }
  return base;
}

export default async function AdminHomePage() {
  const counts = await loadAdminNavCounts();
  const recentLogs = await scorpDb.moderationLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 8,
    include: {
      actor: { include: { profile: true } },
    },
  });

  const activityRows = recentLogs.map((log) => ({
    id: log.id,
    action: log.action,
    createdAt: log.createdAt.toISOString(),
    actorName: log.actor.profile?.displayName ?? log.actor.discordUsername ?? "Staff",
  }));

  return (
    <PortalPageFrame title="Administration" kicker="Cabinet">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/admin/requests"
          className={kpiCardClass(counts.pendingAccessRequests)}
        >
          <p className="font-portal-mono text-3xl tabular-nums text-[var(--scorp-gold)]">
            {counts.pendingAccessRequests}
          </p>
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">Demandes d&apos;accès</p>
        </Link>
        <Link
          href="/admin/patron-requests"
          className={kpiCardClass(counts.pendingPatronRequests)}
        >
          <p className="font-portal-mono text-3xl tabular-nums text-[var(--scorp-gold)]">
            {counts.pendingPatronRequests}
          </p>
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">Rattachements dirigeants</p>
        </Link>
        <Link href="/admin/b2b-agreements" className={kpiCardClass(counts.pendingB2bItems)}>
          <p className="font-portal-mono text-3xl tabular-nums text-[var(--scorp-gold)]">
            {counts.pendingB2bItems}
          </p>
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">B2B et offres en attente</p>
        </Link>
        <Link href="/admin/users" className={kpiCardClass(0)}>
          <p className="font-portal-mono text-3xl tabular-nums text-[var(--scorp-gold)]">
            {counts.totalUsers}
          </p>
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">Comptes enregistrés</p>
        </Link>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Link href="/admin/documents" className="portal-card portal-card--holo scorp-card-lift block p-5">
          <p className="font-display text-lg text-[var(--scorp-gold)]">Mandats cabinet S·CORP.</p>
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">
            Mandats-cadres, enquêtes et accords clients. Atelier brouillons et modèles.
          </p>
        </Link>
        <Link href="/admin/hosted" className="portal-card portal-card--holo scorp-card-lift block p-5">
          <p className="font-display text-lg text-[var(--scorp-gold)]">Médiathèque</p>
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">{facadeAdminHosted.pageLead}</p>
        </Link>
      </div>
      <AdminRecentActivity logs={activityRows} />
    </PortalPageFrame>
  );
}