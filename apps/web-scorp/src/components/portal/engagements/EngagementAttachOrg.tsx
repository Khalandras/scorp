"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ClientPartyPicker } from "@/components/portal/mandats/ClientPartyPicker";

export function EngagementAttachOrg({ engagementId }: { engagementId: string }) {
  const router = useRouter();
  const [orgId, setOrgId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function attach() {
    if (!orgId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/portal/engagements/${engagementId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attachOrganizationId: orgId }),
      });
      if (!res.ok) {
        setError("Rattachement impossible.");
        return;
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="min-w-[14rem] flex-1">
        <ClientPartyPicker
          value={orgId}
          onChange={(id) => setOrgId(id)}
          onQuickCreateOrg={() => router.push("/portal/tools/contracts?create=1&tab=structures")}
        />
      </div>
      <button
        type="button"
        disabled={busy || !orgId}
        className="scorp-btn-primary px-3 py-1.5 text-xs"
        onClick={() => void attach()}
      >
        {busy ? "…" : "Rattacher"}
      </button>
      {error ? <span className="text-xs text-red-400">{error}</span> : null}
    </div>
  );
}