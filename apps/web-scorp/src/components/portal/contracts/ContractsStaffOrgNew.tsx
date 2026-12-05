"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Org = { id: string; displayName: string };

export function ContractsStaffOrgNew({ orgs }: { orgs: Org[] }) {
  const router = useRouter();
  const [orgId, setOrgId] = useState(orgs[0]?.id ?? "");
  const [loading, setLoading] = useState(false);

  async function create() {
    if (!orgId) return;
    setLoading(true);
    const res = await fetch("/api/portal/contracts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employerOrganizationId: orgId }),
    });
    setLoading(false);
    if (!res.ok) return;
    const data = await res.json();
    router.push(`/portal/tools/contracts/${data.id}`);
  }

  if (orgs.length === 0) {
    return (
      <p className="text-xs text-[var(--scorp-muted)]">
        Aucune structure employeur. Créez-en une dans Employeurs ou depuis un dossier client.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        className="text-sm rounded border border-white/15 bg-black/30 px-2 py-2"
        value={orgId}
        onChange={(e) => setOrgId(e.target.value)}
      >
        {orgs.map((o) => (
          <option key={o.id} value={o.id}>
            {o.displayName}
          </option>
        ))}
      </select>
      <button
        type="button"
        disabled={loading || !orgId}
        className="rounded bg-[var(--scorp-gold)]/90 px-4 py-2 text-sm font-medium text-black disabled:opacity-50"
        onClick={() => void create()}
      >
        {loading ? "Création…" : "Nouveau CDI (structure)"}
      </button>
    </div>
  );
}