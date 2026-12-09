"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

type Claim = {
  id: string;
  requestedOrgRole: string;
  claimedRoleLabel: string | null;
  identityNote: string;
  requester: { displayName: string | null };
};

export function OrgPendingClaimsPanel({ orgId }: { orgId: string }) {
  const router = useRouter();
  const [claims, setClaims] = useState<Claim[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/portal/account-claims/pending-for-org?orgId=${encodeURIComponent(orgId)}`);
    if (!res.ok) return;
    const data = (await res.json()) as { claims: Claim[] };
    setClaims(data.claims ?? []);
  }, [orgId]);

  useEffect(() => {
    void load();
  }, [load]);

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
    void load();
    router.refresh();
  }

  if (claims.length === 0) return null;

  return (
    <section className="portal-card mt-6 border border-amber-900/40 bg-amber-950/20 p-4">
      <h2 className="font-display text-lg text-white">Demandes de rattachement en attente</h2>
      <ul className="mt-4 space-y-3">
        {claims.map((c) => (
          <li key={c.id} className="rounded border border-white/10 p-3 text-sm">
            <p className="text-white">{c.requester.displayName ?? "Compte"} · {c.requestedOrgRole}</p>
            <p className="mt-1 text-xs text-[var(--scorp-muted)]">{c.identityNote}</p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                className="scorp-btn-primary text-xs"
                disabled={busyId === c.id}
                onClick={() => void act(c.id, "approve")}
              >
                Approuver
              </button>
              <button
                type="button"
                className="scorp-btn-secondary text-xs"
                disabled={busyId === c.id}
                onClick={() => void act(c.id, "reject")}
              >
                Refuser
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}