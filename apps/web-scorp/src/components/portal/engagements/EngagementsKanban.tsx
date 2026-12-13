"use client";

import { PortalTransitionLink } from "@/components/navigation/PortalTransitionLink";

const COLUMNS = [
  { id: "DRAFT", label: "Brouillon" },
  { id: "NEGOTIATING", label: "Négociation" },
  { id: "FINAL", label: "Final" },
  { id: "VOID", label: "Annulé" },
] as const;

type Row = {
  id: string;
  title: string;
  status: string;
  orgDisplayName: string | null;
};

export function EngagementsKanban({ engagements }: { engagements: Row[] }) {
  return (
    <div className="grid gap-3 overflow-x-auto md:grid-cols-4">
      {COLUMNS.map((col) => {
        const items = engagements.filter((e) => e.status === col.id);
        return (
          <div key={col.id} className="min-w-[12rem] rounded border border-[var(--scorp-border)] bg-black/20 p-2">
            <p className="px-1 text-xs font-medium uppercase tracking-wide text-[var(--scorp-muted)]">
              {col.label} ({items.length})
            </p>
            <ul className="mt-2 space-y-2">
              {items.map((e) => (
                <li key={e.id}>
                  <PortalTransitionLink
                    href={`/portal/tools/engagements/${e.id}`}
                    className="block rounded border border-white/10 p-2 text-xs hover:border-[var(--scorp-gold)]/40"
                  >
                    <span className="text-white">{e.title}</span>
                    {e.orgDisplayName ? (
                      <span className="mt-1 block text-[var(--scorp-muted)]">{e.orgDisplayName}</span>
                    ) : null}
                  </PortalTransitionLink>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}