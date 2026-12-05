"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type PortalUser = { id: string; label: string };

export function EmployerOrgAssignPatron({
  orgId,
  orgName,
  users,
}: {
  orgId: string;
  orgName: string;
  users: PortalUser[];
}) {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function assign() {
    if (!userId) return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/portal/employer-orgs/${orgId}/assign-patron`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    setBusy(false);
    if (!res.ok) {
      setError("Assignation refusée.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
      <select
        className="rounded border border-white/15 bg-black/30 px-2 py-1"
        value={userId}
        onChange={(e) => setUserId(e.target.value)}
      >
        <option value="">Patron portail…</option>
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        disabled={busy || !userId}
        className="rounded border border-[var(--scorp-gold)]/40 px-2 py-1 text-white disabled:opacity-50"
        onClick={() => void assign()}
      >
        Assigner {orgName}
      </button>
      {error && <span className="text-red-300">{error}</span>}
    </div>
  );
}