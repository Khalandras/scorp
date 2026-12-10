"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Row = {
  id: string;
  createdAt: string;
  organizationId: string | null;
  orgName: string | null;
};

export function StructuresSelfServiceAckList({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function ack(logId: string) {
    setBusy(logId);
    const res = await fetch(`/api/portal/moderation/${logId}/ack`, { method: "POST" });
    setBusy(null);
    if (res.ok) router.refresh();
  }

  if (rows.length === 0) {
    return <p className="text-sm text-[var(--scorp-muted)]">Aucune structure en attente d&apos;acquittement.</p>;
  }

  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.id} className="portal-card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
          <div>
            <p className="text-white">{r.orgName ?? "Structure"}</p>
            <p className="text-xs text-[var(--scorp-muted)]">
              {new Date(r.createdAt).toLocaleString("fr-FR")}
              {r.organizationId ? ` · ${r.organizationId}` : ""}
            </p>
          </div>
          <button
            type="button"
            className="scorp-btn-secondary px-3 py-1.5 text-xs"
            disabled={busy === r.id}
            onClick={() => void ack(r.id)}
          >
            Acquitter
          </button>
        </li>
      ))}
    </ul>
  );
}