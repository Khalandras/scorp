import Link from "next/link";
import { moderationBadgeClass, moderationLabelForAction } from "@/lib/admin/moderation-labels";

export type AdminRecentActivityRow = {
  id: string;
  action: string;
  createdAt: string;
  actorName: string;
};

export function AdminRecentActivity({ logs }: { logs: AdminRecentActivityRow[] }) {
  return (
    <section className="portal-card portal-card--holo mt-8 p-6">
      <h2 className="font-display text-lg text-white">Activité récente</h2>
      <ul className="mt-4 space-y-3 text-sm">
        {logs.map((log) => {
          const { label, tone } = moderationLabelForAction(log.action);
          return (
            <li key={log.id} className="flex flex-wrap items-center gap-2 border-b border-[var(--portal-border)] pb-3 last:border-0">
              <span
                className={`font-portal-mono rounded border px-2 py-0.5 text-[10px] uppercase tracking-wider ${moderationBadgeClass(tone)}`}
              >
                {label}
              </span>
              <span className="text-[var(--scorp-text)]">{log.actorName}</span>
              <span className="text-xs text-[var(--scorp-muted)]">
                {new Date(log.createdAt).toLocaleString("fr-FR")}
              </span>
            </li>
          );
        })}
        {logs.length === 0 ? (
          <li className="text-[var(--scorp-muted)]">Aucune entrée.</li>
        ) : null}
      </ul>
      <Link href="/admin/journal" className="scorp-link mt-4 inline-block text-sm">
        Voir tout le journal
      </Link>
    </section>
  );
}