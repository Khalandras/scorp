"use client";

import { useCallback, useState } from "react";

export type CrmLogRow = {
  id: string;
  kind: string;
  summary: string;
  createdAt: string;
  authorName?: string;
};

const KIND_OPTIONS = [
  { value: "NOTE", label: "Note" },
  { value: "CALL", label: "Appel" },
  { value: "MEETING", label: "RDV" },
] as const;

export function QuickInteractionBar({
  organizationId,
  clientRecordId,
  matterId,
  initialLogs = [],
  compact = false,
  onLogged,
}: {
  organizationId?: string;
  clientRecordId?: string;
  matterId?: string;
  initialLogs?: CrmLogRow[];
  compact?: boolean;
  onLogged?: () => void;
}) {
  const [summary, setSummary] = useState("");
  const [kind, setKind] = useState<(typeof KIND_OPTIONS)[number]["value"]>("NOTE");
  const [logs, setLogs] = useState(initialLogs);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(async () => {
    const text = summary.trim();
    if (!text || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/portal/crm/interactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId,
          clientRecordId,
          matterId,
          kind,
          summary: text,
        }),
      });
      if (!res.ok) {
        setError("Enregistrement impossible");
        return;
      }
      const data = (await res.json()) as { log: CrmLogRow };
      setLogs((prev) => [
        {
          id: data.log.id,
          kind: data.log.kind,
          summary: data.log.summary,
          createdAt: data.log.createdAt,
          authorName: "Vous",
        },
        ...prev,
      ].slice(0, 10));
      setSummary("");
      onLogged?.();
    } finally {
      setBusy(false);
    }
  }, [summary, busy, organizationId, clientRecordId, matterId, kind, onLogged]);

  return (
    <div className={compact ? "space-y-2" : "portal-card space-y-3 p-4"}>
      {!compact ? (
        <p className="text-xs font-medium text-[var(--scorp-gold)]">Échange rapide</p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <select
          className="scorp-field max-w-[6rem] text-xs"
          value={kind}
          onChange={(e) => setKind(e.target.value as typeof kind)}
        >
          {KIND_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <input
          type="text"
          className="scorp-field min-w-[12rem] flex-1 text-sm"
          placeholder="+ Noter un échange rapide…"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void submit();
            }
          }}
          disabled={busy}
        />
        <button
          type="button"
          className="scorp-btn-primary text-xs"
          disabled={busy || !summary.trim()}
          onClick={() => void submit()}
        >
          Entrée
        </button>
      </div>
      {error ? <p className="text-xs text-red-300">{error}</p> : null}
      {logs.length > 0 ? (
        <ul className={`space-y-1 text-xs text-[var(--scorp-muted)] ${compact ? "mt-2" : ""}`}>
          {logs.slice(0, compact ? 5 : 8).map((l) => (
            <li key={l.id}>
              <span className="text-white/80">{l.summary}</span>
              <span className="ml-1">
                · {new Date(l.createdAt).toLocaleDateString("fr-FR")} · {l.kind}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}