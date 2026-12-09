"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Row = {
  id: string;
  kind: string;
  identityNote: string;
  claimedRoleLabel: string | null;
  requestedOrgRole: string | null;
  createdAt: string | Date;
  requester: { profile: { displayName: string } | null; loginUsername: string | null };
  clientRecord: { displayName: string } | null;
  employerOrg: { displayName: string; legalName: string } | null;
};

export function AccountClaimsReviewList({ initialRows }: { initialRows: Row[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function act(id: string, action: "approve" | "reject") {
    let resolutionNote = "";
    if (action === "reject") {
      resolutionNote = window.prompt("Motif du refus")?.trim() ?? "";
      if (resolutionNote.length < 3) return;
    }
    setBusyId(id);
    const res = await fetch(`/api/portal/account-claims/${id}/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resolutionNote: resolutionNote || undefined }),
    });
    setBusyId(null);
    if (!res.ok) return;
    setRows((r) => r.filter((x) => x.id !== id));
    router.refresh();
  }

  if (rows.length === 0) {
    return <p className="text-sm text-[var(--scorp-muted)]">Aucune demande en attente.</p>;
  }

  return (
    <ul className="space-y-4">
      {rows.map((r) => (
        <li key={r.id} className="portal-card p-4">
          <p className="text-sm text-white">
            {r.requester.profile?.displayName ?? r.requester.loginUsername ?? "Compte"} · {r.kind}
          </p>
          <p className="mt-1 text-xs text-[var(--scorp-muted)]">
            {r.clientRecord?.displayName ?? r.employerOrg?.legalName ?? "Cible"}
            {r.requestedOrgRole ? ` · rôle ${r.requestedOrgRole}` : ""}
            {r.claimedRoleLabel ? ` · ${r.claimedRoleLabel}` : ""}
          </p>
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">{r.identityNote}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className="scorp-btn-primary text-sm"
              disabled={busyId === r.id}
              onClick={() => void act(r.id, "approve")}
            >
              Approuver &amp; rattacher
            </button>
            <button
              type="button"
              className="scorp-btn-secondary text-sm"
              disabled={busyId === r.id}
              onClick={() => void act(r.id, "reject")}
            >
              Refuser
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}