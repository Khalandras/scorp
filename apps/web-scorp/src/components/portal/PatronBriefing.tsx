"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { PatronBriefingData } from "@/lib/portal/load-patron-briefing";

export function PatronBriefing({ data }: { data: PatronBriefingData }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function markPaid(installmentId: string) {
    setBusy(installmentId);
    await fetch(`/api/portal/engagements/installments/${encodeURIComponent(installmentId)}/pay`, {
      method: "POST",
    });
    setBusy(null);
    router.refresh();
  }

  const weekUsd = (data.treasury.weekTotalCents / 100).toLocaleString("fr-FR");

  return (
    <section className="portal-card portal-corner-frame mb-3 p-3">
      <h2 className="text-xs font-medium uppercase tracking-wide text-[var(--scorp-gold)]">
        Briefing du patron
      </h2>
      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <div className="rounded border border-white/10 bg-black/15 p-2.5 text-sm">
          <h3 className="text-xs uppercase tracking-wide text-[var(--scorp-muted)]">
            Trésorerie semaine
          </h3>
          <p className="mt-1.5 font-display text-base text-white">
            {data.treasury.weekTotalCents > 0 ? `${weekUsd} $ attendus` : "Aucun montant fixe cette semaine"}
          </p>
          <ul className="mt-3 space-y-2 text-xs">
            {data.treasury.rows.map((row) => (
              <li key={row.installmentId} className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {row.orgName} · {row.label}
                </span>
                <button
                  type="button"
                  disabled={busy === row.installmentId}
                  className="text-[var(--scorp-gold)]"
                  onClick={() => void markPaid(row.installmentId)}
                >
                  Encaissé
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded border border-white/10 bg-black/15 p-2.5 text-sm">
          <h3 className="text-xs uppercase tracking-wide text-[var(--scorp-muted)]">
            Inactivité et renouvellements
          </h3>
          <ul className="mt-2 max-h-36 space-y-1.5 overflow-y-auto text-xs">
            {data.radar.length === 0 ? (
              <li className="text-[var(--scorp-muted)]">Rien à signaler.</li>
            ) : (
              data.radar.map((r) => (
                <li key={`${r.id}-${r.reason}`}>
                  <Link href={r.href} className="scorp-link">
                    {r.displayName}
                  </Link>
                  <span className="mt-0.5 block text-[var(--scorp-muted)]">{r.reason}</span>
                </li>
              ))
            )}
          </ul>
        </div>

        <div className="rounded border border-white/10 bg-black/15 p-2.5 text-sm">
          <h3 className="text-xs uppercase tracking-wide text-[var(--scorp-muted)]">
            Privilèges barter actifs
          </h3>
          <ul className="mt-2 max-h-28 space-y-1.5 overflow-y-auto text-xs">
            {data.barter.length === 0 ? (
              <li className="text-[var(--scorp-muted)]">Aucun avantage en nature indexé.</li>
            ) : (
              data.barter.map((b, i) => (
                <li key={`${b.orgName}-${b.title}-${i}`}>
                  <span className="text-white">{b.orgName}</span>
                  <span className="text-[var(--scorp-muted)]">
                    {" "}
                    · {b.title} · {b.quotaLabel}
                  </span>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}