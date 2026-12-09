"use client";

import { PortalTransitionLink } from "@/components/navigation/PortalTransitionLink";
import { useMemo, useState } from "react";
import { LiveSearchInput } from "@/components/ui/LiveSearchInput";
import { haystackIncludes } from "@/lib/portal/search-normalize";

export type ClientListRow = {
  id: string;
  displayName: string;
  phone: string | null;
  organizationName: string | null;
};

export function ClientsListWorkspace({ clients }: { clients: ClientListRow[] }) {
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    if (!q.trim()) return clients;
    return clients.filter((c) =>
      haystackIncludes(
        [c.displayName, c.phone ?? "", c.organizationName ?? ""].join(" "),
        q,
      ),
    );
  }, [clients, q]);

  return (
    <div className="space-y-4">
      <LiveSearchInput
        value={q}
        onChange={setQ}
        matchCount={filtered.length}
        totalCount={clients.length}
        placeholder="Nom, téléphone, entreprise…"
      />
      <ul className="divide-y divide-white/10 rounded border border-[var(--portal-border)]">
        {filtered.length === 0 ? (
          <li className="p-6 text-sm text-[var(--scorp-muted)]">Aucun client.</li>
        ) : (
          filtered.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 p-4 hover:bg-white/[0.03]">
              <PortalTransitionLink
                href={`/portal/clients/${c.id}`}
                className="scorp-link font-medium text-[var(--scorp-gold)]"
              >
                {c.displayName}
              </PortalTransitionLink>
              <span className="text-xs text-[var(--scorp-muted)]">
                {c.phone ? `${c.phone} · ` : ""}
                {c.organizationName ?? "Sans structure"}
              </span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}