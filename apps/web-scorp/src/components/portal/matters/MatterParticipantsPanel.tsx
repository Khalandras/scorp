"use client";

import { useCallback, useEffect, useState } from "react";
import { MatterParticipantRole } from "@khalandras/db-scorp";

type ParticipantRow = {
  id: string;
  role: MatterParticipantRole;
  displayName: string;
  notes: string | null;
};

const ROLE_LABELS: Record<MatterParticipantRole, string> = {
  CLIENT_PRINCIPAL: "Client principal",
  CO_ACCUSE: "Co-accusé",
  SOCIETE_CONCERNEE: "Société concernée",
  TEMOIN: "Témoin",
  PARTIE_ADVERSE: "Partie adverse",
  PROCUREUR_DOJ: "Procureur / DOJ",
};

export function MatterParticipantsPanel({
  matterId,
  clientRecordId,
}: {
  matterId: string;
  clientRecordId: string | null;
}) {
  const [rows, setRows] = useState<ParticipantRow[]>([]);
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<MatterParticipantRole>(MatterParticipantRole.TEMOIN);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/portal/matters/${matterId}/participants`);
    if (!res.ok) return;
    const data = (await res.json()) as { participants: ParticipantRow[] };
    setRows(data.participants ?? []);
  }, [matterId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (clientRecordId && rows.length === 0) {
      void fetch(`/api/portal/matters/${matterId}/participants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seed-client-principal", clientRecordId }),
      }).then(() => load());
    }
  }, [clientRecordId, matterId, rows.length, load]);

  async function addParticipant() {
    if (!displayName.trim()) return;
    setBusy(true);
    await fetch(`/api/portal/matters/${matterId}/participants`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role, displayName: displayName.trim() }),
    });
    setDisplayName("");
    setBusy(false);
    void load();
  }

  async function remove(id: string) {
    await fetch(`/api/portal/matters/${matterId}/participants?participantId=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    void load();
  }

  return (
    <div className="portal-card space-y-3 p-4">
      <p className="text-sm text-white">Parties au dossier</p>
      <ul className="space-y-2 text-sm">
        {rows.length === 0 ? (
          <li className="text-[var(--scorp-muted)]">Aucune partie enregistrée.</li>
        ) : (
          rows.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-2">
              <span>
                <span className="text-[var(--scorp-muted)]">{ROLE_LABELS[p.role]}</span>
                <span className="text-white"> · {p.displayName}</span>
              </span>
              {p.role !== MatterParticipantRole.CLIENT_PRINCIPAL ? (
                <button
                  type="button"
                  className="text-xs text-red-300/90"
                  onClick={() => void remove(p.id)}
                >
                  Retirer
                </button>
              ) : null}
            </li>
          ))
        )}
      </ul>
      <div className="flex flex-wrap gap-2">
        <select
          className="scorp-field text-xs"
          value={role}
          onChange={(e) => setRole(e.target.value as MatterParticipantRole)}
        >
          {(Object.keys(ROLE_LABELS) as MatterParticipantRole[])
            .filter((r) => r !== MatterParticipantRole.CLIENT_PRINCIPAL)
            .map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
        </select>
        <input
          className="scorp-field min-w-[10rem] flex-1 text-sm"
          placeholder="Nom affiché"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
        />
        <button
          type="button"
          disabled={busy}
          className="scorp-btn-secondary px-3 py-1.5 text-xs"
          onClick={() => void addParticipant()}
        >
          Ajouter
        </button>
      </div>
    </div>
  );
}