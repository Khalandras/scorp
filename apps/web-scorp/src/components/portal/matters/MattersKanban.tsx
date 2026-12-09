"use client";

import { MatterStatus } from "@khalandras/db-scorp";
import { MatterListCard } from "@/components/portal/matters/MatterListCard";
import type { SerializedMatterRow } from "@/components/portal/matters/MattersListWorkspace";

const COLS: { status: MatterStatus; label: string }[] = [
  { status: MatterStatus.OPEN, label: "Ouvert" },
  { status: MatterStatus.SUSPENDED, label: "Suspendu" },
  { status: MatterStatus.CLOSED, label: "Clôturé" },
];

export function MattersKanban({
  matters,
  staffMode,
}: {
  matters: SerializedMatterRow[];
  staffMode: boolean;
}) {
  return (
    <div className="mt-6 grid gap-3 lg:grid-cols-3">
      {COLS.map((col) => {
        const items = matters.filter((m) => m.status === col.status);
        return (
          <section key={col.status} className="portal-card portal-card--holo min-h-[12rem] p-3">
            <h3 className="text-xs uppercase tracking-wider text-[var(--scorp-muted)]">
              {col.label} · {items.length}
            </h3>
            <ul className="mt-3 space-y-2">
              {items.map((m) => (
                <li key={m.id}>
                  <MatterListCard
                    matter={{
                      ...m,
                      assignments: m.assignments.map(({ userId: _uid, ...rest }) => rest),
                    }}
                    organizationDisplayName={m.organizationDisplayName}
                    staffMode={staffMode}
                  />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}