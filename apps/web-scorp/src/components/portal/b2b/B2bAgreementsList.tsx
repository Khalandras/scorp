"use client";

import { PortalTransitionLink } from "@/components/navigation/PortalTransitionLink";
import { useEffect, useMemo, useState } from "react";
import { LiveSearchInput } from "@/components/ui/LiveSearchInput";
import { haystackIncludes } from "@/lib/portal/search-normalize";
import { facadePortalB2b } from "@/content/facade";
import { STATUS_LABELS, getListNextStepHint } from "@/lib/b2b/b2b-convention-wizard";

type Row = {
  id: string;
  title: string;
  status: string;
  reference: string;
  authorOrg: { displayName: string };
  counterpartyOrg: { displayName: string };
  updatedAt: string;
};

export function B2bAgreementsList({ organizationId }: { organizationId?: string }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  useEffect(() => {
    const q = organizationId ? `?organizationId=${encodeURIComponent(organizationId)}` : "";
    fetch(`/api/portal/b2b/agreements${q}`)
      .then((r) => r.json())
      .then((d) => setRows(d.agreements ?? []))
      .finally(() => setLoading(false));
  }, [organizationId]);

  const filtered = useMemo(() => {
    if (!q.trim()) return rows;
    return rows.filter((r) =>
      haystackIncludes(
        [r.title, r.reference, r.authorOrg.displayName, r.counterpartyOrg.displayName].join(" "),
        q,
      ),
    );
  }, [rows, q]);

  if (loading) return <p className="text-sm text-[var(--scorp-muted)]">Chargement…</p>;

  if (rows.length === 0) {
    return <p className="text-sm text-[var(--scorp-muted)]">{facadePortalB2b.emptyList}</p>;
  }

  return (
    <div className="space-y-4">
      <LiveSearchInput
        value={q}
        onChange={setQ}
        matchCount={filtered.length}
        totalCount={rows.length}
        placeholder="Réf., structure, titre…"
      />
    <ul className="space-y-3">
      {filtered.map((r) => (
        <li key={r.id}>
          <PortalTransitionLink
            href={`/portal/conventions/${r.id}`}
            className="portal-card block p-4 text-sm scorp-card-lift"
          >
            <p className="text-white">{r.title}</p>
            <p className="mt-1 text-xs text-[var(--scorp-muted)]">
              {r.reference} · {STATUS_LABELS[r.status] ?? r.status}
            </p>
            {getListNextStepHint(r.status) ? (
              <p className="mt-1 text-xs text-[var(--scorp-gold)]/90">{getListNextStepHint(r.status)}</p>
            ) : null}
            <p className="text-xs text-[var(--scorp-muted)]">
              {r.authorOrg.displayName} ↔ {r.counterpartyOrg.displayName}
            </p>
          </PortalTransitionLink>
        </li>
      ))}
    </ul>
    </div>
  );
}