"use client";

import Link from "next/link";
import { LedgerReveal } from "@/components/ledger/LedgerReveal";

type Vehicle = { id: string; plateDisplay: string };
type Person = { id: string; displayName: string };

export function LedgerResultsPanel({
  vehicles,
  persons,
}: {
  vehicles: Vehicle[];
  persons: Person[];
}) {
  return (
    <div className="mt-8 grid gap-6 md:grid-cols-2">
      <LedgerReveal staggerIndex={0}>
        <div className="ledger-order-panel p-4">
          <h2 className="text-sm text-[var(--ledger-muted)]">Véhicules</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {vehicles.map((v) => (
              <li key={v.id}>
                <Link href={`/ledger/vehicles/${v.id}`} className="scorp-link font-mono">
                  {v.plateDisplay}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </LedgerReveal>
      <LedgerReveal staggerIndex={1}>
        <div className="ledger-order-panel p-4">
          <h2 className="text-sm text-[var(--ledger-muted)]">Personnes</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {persons.map((p) => (
              <li key={p.id}>
                <Link href={`/ledger/persons/${p.id}`} className="scorp-link">
                  {p.displayName}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </LedgerReveal>
    </div>
  );
}
