"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ContractsNewButton({
  organizationId,
  label = "Nouveau contrat",
}: {
  organizationId?: string;
  label?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function create() {
    setLoading(true);
    const res = await fetch("/api/portal/contracts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(organizationId ? { employerOrganizationId: organizationId } : {}),
    });
    setLoading(false);
    if (!res.ok) return;
    const data = await res.json();
    router.push(`/portal/tools/contracts/${data.id}`);
  }

  return (
    <button
      type="button"
      className="rounded bg-[var(--scorp-gold)]/90 px-4 py-2 text-sm font-medium text-black disabled:opacity-50"
      disabled={loading}
      onClick={() => void create()}
    >
      {loading ? "Création…" : label}
    </button>
  );
}