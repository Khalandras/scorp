import { AdminNav } from "@/components/admin/AdminNav";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { requireStaff } from "@/lib/session";
import { scorpDb } from "@khalandras/db-scorp";

export default async function AdminJournalPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string }>;
}) {
  await requireStaff();
  const { action } = await searchParams;

  const logs = await scorpDb.moderationLog.findMany({
    where: action ? { action } : {},
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      actor: { include: { profile: true } },
    },
  });

  const actions = [...new Set(logs.map((l) => l.action))];

  return (
    <PortalPageFrame title="Journal de modération" kicker="Administration">
      <AdminNav />
      <p className="text-sm text-[var(--scorp-muted)]">100 dernières entrées.</p>
      {actions.length > 0 ? (
        <p className="mt-2 text-xs text-[var(--scorp-muted)]">
          Filtres :{" "}
          <a href="/admin/journal" className="scorp-link">
            Tout
          </a>
          {actions.map((a) => (
            <span key={a}>
              {" · "}
              <a href={`/admin/journal?action=${encodeURIComponent(a)}`} className="scorp-link">
                {a}
              </a>
            </span>
          ))}
        </p>
      ) : null}
      <ul className="mt-8 space-y-3 text-sm">
        {logs.map((log) => (
          <li key={log.id} className="portal-card p-4">
            <p className="text-white">
              {log.action} · {log.createdAt.toLocaleString("fr-FR")}
            </p>
            <p className="mt-1 text-xs text-[var(--scorp-muted)]">
              Par {log.actor.profile?.displayName ?? log.actor.discordUsername}
              {log.targetUserId ? ` · cible ${log.targetUserId.slice(0, 8)}…` : ""}
            </p>
            {log.payload ? (
              <pre className="mt-2 overflow-x-auto text-xs text-[var(--scorp-muted)]">
                {JSON.stringify(log.payload, null, 2)}
              </pre>
            ) : null}
          </li>
        ))}
      </ul>
    </PortalPageFrame>
  );
}
