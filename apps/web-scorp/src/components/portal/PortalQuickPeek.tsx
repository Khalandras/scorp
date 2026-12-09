"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PortalTransitionLink } from "@/components/navigation/PortalTransitionLink";

type PeekSummary = {
  label: string;
  status?: string;
  clientName?: string | null;
  nextDeadlineAt?: string | null;
  events?: { label: string; occurredAt: string }[];
};

function parsePeek(raw: string | null): { type: string; id: string } | null {
  if (!raw) return null;
  const m = raw.match(/^(\w+):(.+)$/);
  if (!m) return null;
  return { type: m[1]!, id: m[2]! };
}

export function PortalQuickPeek() {
  const sp = useSearchParams();
  const router = useRouter();
  const peek = parsePeek(sp.get("peek"));
  const [summary, setSummary] = useState<PeekSummary | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!peek) {
      setSummary(null);
      return;
    }
    setLoading(true);
    void fetch(`/api/portal/peek/${encodeURIComponent(peek.type)}/${encodeURIComponent(peek.id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.label === "string") {
          setSummary({
            label: d.label,
            status: d.status,
            clientName: d.clientName,
            nextDeadlineAt: d.nextDeadlineAt,
            events: d.events,
          });
        } else setSummary(null);
      })
      .catch(() => setSummary(null))
      .finally(() => setLoading(false));
  }, [peek?.type, peek?.id]);

  if (!peek) return null;

  const href =
    peek.type === "matter"
      ? `/portal/matters/${peek.id}`
      : peek.type === "client"
        ? `/portal/clients/${peek.id}`
        : null;

  if (!href) return null;

  return (
    <div
      className="fixed inset-y-0 right-0 z-50 w-full max-w-md border-l border-[var(--portal-border)] bg-[var(--portal-bg)] p-5 shadow-xl"
      role="dialog"
      aria-label="Aperçu rapide"
    >
      <button
        type="button"
        className="text-xs text-[var(--scorp-muted)]"
        onClick={() => {
          const p = new URLSearchParams(sp.toString());
          p.delete("peek");
          router.replace(`?${p.toString()}`, { scroll: false });
        }}
      >
        Fermer
      </button>
      {loading ? <p className="mt-4 text-sm text-[var(--scorp-muted)]">Chargement…</p> : null}
      {summary ? (
        <div className="mt-4 space-y-2">
          <p className="text-sm text-white">{summary.label}</p>
          {summary.status ? (
            <p className="text-xs text-[var(--scorp-muted)]">Statut · {summary.status}</p>
          ) : null}
          {summary.clientName ? (
            <p className="text-xs text-[var(--scorp-muted)]">Client · {summary.clientName}</p>
          ) : null}
          {summary.nextDeadlineAt ? (
            <p className="text-xs text-[var(--scorp-muted)]">
              Échéance · {new Date(summary.nextDeadlineAt).toLocaleDateString("fr-FR")}
            </p>
          ) : null}
          {summary.events?.length ? (
            <ul className="mt-3 space-y-1 text-xs text-[var(--scorp-muted)]">
              {summary.events.map((e, i) => (
                <li key={i}>
                  {e.label} · {new Date(e.occurredAt).toLocaleDateString("fr-FR")}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : !loading ? (
        <p className="mt-4 text-xs text-[var(--scorp-muted)]">Réf. {peek.id}</p>
      ) : null}
      <PortalTransitionLink href={href} className="scorp-btn-primary mt-6 inline-flex px-4 py-2 text-sm">
        Ouvrir la fiche complète
      </PortalTransitionLink>
    </div>
  );
}