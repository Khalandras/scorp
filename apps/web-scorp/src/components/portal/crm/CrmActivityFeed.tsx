import type { CrmLogRow } from "@/components/portal/crm/QuickInteractionBar";

export function CrmActivityFeed({ logs, title = "Activité CRM" }: { logs: CrmLogRow[]; title?: string }) {
  if (logs.length === 0) {
    return (
      <p className="text-sm text-[var(--scorp-muted)]">Aucune interaction enregistrée.</p>
    );
  }
  return (
    <ul className="space-y-2 text-sm">
      {logs.map((l) => (
        <li key={l.id} className="border-b border-white/5 pb-2">
          <p className="text-white">{l.summary}</p>
          <p className="text-xs text-[var(--scorp-muted)]">
            {l.authorName ?? "Cabinet"} · {l.kind} ·{" "}
            {new Date(l.createdAt).toLocaleString("fr-FR")}
          </p>
        </li>
      ))}
    </ul>
  );
}