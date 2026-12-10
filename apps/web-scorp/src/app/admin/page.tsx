import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { requireStaff } from "@/lib/session";
import { RequestStatus, scorpDb } from "@khalandras/db-scorp";

export default async function AdminHomePage() {
  await requireStaff();
  const [pendingCount, patronPendingCount, userCount, recentLogs] = await Promise.all([
    scorpDb.accessRequest.count({ where: { status: RequestStatus.PENDING } }),
    scorpDb.patronAttachmentRequest.count({ where: { status: RequestStatus.PENDING } }),
    scorpDb.user.count(),
    scorpDb.moderationLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: {
        actor: { include: { profile: true } },
      },
    }),
  ]);

  return (
    <PortalPageFrame title="Administration" kicker="Cabinet">
      <AdminNav />
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/admin/requests" className="portal-card scorp-card-lift block p-6">
          <p className="text-3xl font-display text-[var(--scorp-gold)]">{pendingCount}</p>
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">Demandes en attente</p>
        </Link>
        <Link href="/admin/patron-requests" className="portal-card scorp-card-lift block p-6">
          <p className="text-3xl font-display text-[var(--scorp-gold)]">{patronPendingCount}</p>
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">Rattachements dirigeants</p>
        </Link>
        <Link href="/admin/users" className="portal-card scorp-card-lift block p-6">
          <p className="text-3xl font-display text-[var(--scorp-gold)]">{userCount}</p>
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">Comptes enregistrés</p>
        </Link>
        <Link href="/admin/documents" className="portal-card scorp-card-lift block p-6 sm:col-span-2">
          <p className="font-display text-lg text-[var(--scorp-gold)]">Documents</p>
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">Mandats et conventions (Humane Labs)</p>
        </Link>
        <Link href="/admin/hosted" className="portal-card scorp-card-lift block p-6 sm:col-span-2">
          <p className="font-display text-lg text-[var(--scorp-gold)]">Fichiers hébergés</p>
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">Images publiques scorp.khalandras.eu pour Discord et fiches dossier</p>
        </Link>
      </div>
      <section className="portal-card mt-8 p-6">
        <h2 className="font-display text-lg text-white">Activité récente</h2>
        <ul className="mt-4 space-y-2 text-sm text-[var(--scorp-muted)]">
          {recentLogs.map((log) => (
            <li key={log.id}>
              <span className="text-[var(--scorp-text)]">
                {log.actor.profile?.displayName ?? "Staff"}
              </span>{" "}
              · {log.action} · {log.createdAt.toLocaleString("fr-FR")}
            </li>
          ))}
          {recentLogs.length === 0 ? <li>Aucune entrée.</li> : null}
        </ul>
        <Link href="/admin/journal" className="scorp-link mt-4 inline-block text-sm">
          Voir tout le journal
        </Link>
      </section>
    </PortalPageFrame>
  );
}
