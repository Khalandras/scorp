"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const COMPACT_CLASS =
  "rounded border border-[var(--portal-border)] bg-transparent px-2 py-1 text-[10px] font-medium text-white hover:border-[var(--scorp-gold)] hover:text-[var(--scorp-gold)] disabled:opacity-50";

const DEFAULT_CLASS =
  "rounded bg-[var(--scorp-gold)]/90 px-4 py-2 text-sm font-medium text-black disabled:opacity-50";

export function ContractsNewButton({
  organizationId,
  label = "Nouveau contrat",
  className,
  compact = false,
}: {
  organizationId?: string;
  label?: string;
  className?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function create(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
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
      className={className ?? (compact ? COMPACT_CLASS : DEFAULT_CLASS)}
      disabled={loading}
      onClick={(e) => void create(e)}
    >
      {loading ? "…" : label}
    </button>
  );
}