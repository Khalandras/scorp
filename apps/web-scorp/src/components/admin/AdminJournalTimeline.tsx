"use client";

import { useMemo, useState } from "react";
import { AdminStatusBadge } from "@/components/admin/AdminStatusBadge";
import { moderationLabelForAction } from "@/lib/admin/moderation-labels";
import type { AdminBadgeTone } from "@/lib/admin/admin-labels";
import { haystackIncludes } from "@/lib/portal/search-normalize";

export type AdminJournalRow = {
  id: string;
  action: string;
  createdAt: string;
  actorName: string;
  actorDiscord: string;
  targetUserId: string | null;
  payload: unknown;
};

export function AdminJournalTimeline({ logs }: { logs: AdminJournalRow[] }) {
  const [actorQuery, setActorQuery] = useState("");
  const [actionQuery, setActionQuery] = useState("");

  const filtered = useMemo(() => {
    const aq = actorQuery.trim();
    const act = actionQuery.trim();
    return logs.filter((log) => {
      if (aq && !haystackIncludes([log.actorName, log.actorDiscord].join(" "), aq)) return false;
      if (act) {
        const { label } = moderationLabelForAction(log.action);
        if (!haystackIncludes([log.action, label].join(" "), act)) return false;
      }
      return true;
    });
  }, [logs, actorQuery, actionQuery]);

  return (
    <div className="mt-4">
      <div className="portal-card portal-card--holo flex flex-col gap-3 p-4 sm:flex-row">
        <input
          value={actorQuery}
          onChange={(e) => setActorQuery(e.target.value)}
          placeholder="Filtrer acteur (nom, Discord)…"
          className="scorp-field flex-1"
        />
        <input
          value={actionQuery}
          onChange={(e) => setActionQuery(e.target.value)}
          placeholder="Filtrer action…"
          className="scorp-field flex-1"
        />
      </div>
      <ul className="mt-4 space-y-3">
        {filtered.map((log) => {
          const { label, tone } = moderationLabelForAction(log.action);
          return (
            <li key={log.id} className="portal-card portal-card--holo p-4 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <AdminStatusBadge label={label} tone={tone as AdminBadgeTone} />
                <span className="text-xs text-[var(--scorp-muted)]">
                  {new Date(log.createdAt).toLocaleString("fr-FR")}
                </span>
              </div>
              <p className="mt-2 text-[var(--scorp-text)]">
                {log.actorName}
                <span className="text-[var(--scorp-muted)]"> ({log.actorDiscord})</span>
              </p>
              {log.targetUserId ? (
                <p className="mt-1 text-xs text-[var(--scorp-muted)]">
                  Cible utilisateur {log.targetUserId.slice(0, 10)}…
                </p>
              ) : null}
              {log.payload != null ? (
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs text-[var(--scorp-gold)]">Voir JSON brut</summary>
                  <pre className="mt-2 max-h-48 overflow-auto text-xs text-[var(--scorp-muted)]">
                    {JSON.stringify(log.payload, null, 2)}
                  </pre>
                </details>
              ) : null}
            </li>
          );
        })}
        {filtered.length === 0 ? (
          <li className="text-sm text-[var(--scorp-muted)]">Aucune entrée pour ce filtre.</li>
        ) : null}
      </ul>
    </div>
  );
}