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
    <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar lg:grid lg:grid-cols-4 lg:overflow-visible lg:snap-none">
      {COLUMNS.map((col) => {
        const items = engagements.filter((e) => e.status === col.id);
        return (
          <div
            key={col.id}
            className="min-w-[260px] shrink-0 snap-start rounded border border-[var(--scorp-border)] bg-black/20 p-2 lg:min-w-0"
          >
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
                    <p className="font-medium text-white">{e.title}</p>
                    {e.orgDisplayName ? (
                      <p className="mt-1 text-[var(--scorp-muted)]">{e.orgDisplayName}</p>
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