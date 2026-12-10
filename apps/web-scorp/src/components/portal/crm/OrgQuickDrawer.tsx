"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { QuickInteractionBar } from "@/components/portal/crm/QuickInteractionBar";

type Preview = {
  org: {
    id: string;
    displayName: string;
    legalName: string;
    representativeName: string;
    crmStage: string;
    accountTier: string;
    lastInteractionAt: string | null;
  };
  patronName: string | null;
  coOwners: string[];
  installments: {
    id: string;
    label: string;
    status: string;
    dueAt: string | null;
    amountCents: number | null;
    percent: string | null;
    engagementTitle: string;
  }[];
  inKind: { engagementTitle: string; title: string; quotaLabel: string }[];
  logs: {
    id: string;
    kind: string;
    summary: string;
    createdAt: string;
    authorName: string;
  }[];
  threads: { id: string; title: string; status: string; updatedAt: string }[];
  dossierHref: string;
};

export function OrgQuickDrawer({
  orgId,
  open,
  onClose,
}: {
  orgId: string | null;
  open: boolean;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [data, setData] = useState<Preview | null>(null);
  const [busyPay, setBusyPay] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const load = useCallback(async () => {
    if (!orgId) return;
    const res = await fetch(`/api/portal/crm/quick-preview?orgId=${encodeURIComponent(orgId)}`);
    if (!res.ok) return;
    setData((await res.json()) as Preview);
  }, [orgId]);

  useEffect(() => {
    if (open && orgId) void load();
  }, [open, orgId, load]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  async function markPaid(installmentId: string) {
    setBusyPay(installmentId);
    await fetch(`/api/portal/engagements/installments/${encodeURIComponent(installmentId)}/pay`, {
      method: "POST",
    });
    setBusyPay(null);
    void load();
  }

  if (!open || !mounted || !orgId) return null;

  return createPortal(
    <div className="fixed inset-0 z-[200] flex justify-end bg-black/50 normal-case" role="dialog" aria-modal>
      <button type="button" className="flex-1" aria-label="Fermer" onClick={onClose} />
      <aside className="portal-card portal-corner-frame relative z-[1] h-full w-full max-w-md overflow-y-auto border-l border-[var(--portal-border)] bg-[var(--portal-depth-panel)] p-4 shadow-2xl normal-case">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-[var(--scorp-gold)]">Aperçu structure</h2>
          <button type="button" onClick={onClose} className="text-xs text-[var(--scorp-muted)]">
            Fermer
          </button>
        </div>
        {!data ? (
          <p className="mt-4 text-sm text-[var(--scorp-muted)]">Chargement…</p>
        ) : (
          <div className="mt-4 space-y-4 text-sm">
            <div>
              <p className="text-white font-medium">{data.org.displayName}</p>
              <p className="text-xs text-[var(--scorp-muted)]">{data.org.legalName}</p>
              <p className="mt-1 text-xs text-[var(--scorp-muted)]">
                {data.org.crmStage} · tier {data.org.accountTier}
              </p>
              {data.patronName ? (
                <p className="mt-1 text-xs">Patron : {data.patronName}</p>
              ) : null}
              {data.coOwners.length > 0 ? (
                <p className="text-xs text-[var(--scorp-muted)]">Copatrons : {data.coOwners.join(", ")}</p>
              ) : null}
            </div>

            {data.installments.length > 0 ? (
              <section>
                <h3 className="text-xs uppercase tracking-wide text-[var(--scorp-gold)]">Trésorerie</h3>
                <ul className="mt-2 space-y-2">
                  {data.installments.map((i) => (
                    <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                      <span className="text-xs">
                        {i.engagementTitle} · {i.label}
                        {i.amountCents != null
                          ? ` · ${(i.amountCents / 100).toLocaleString("fr-FR")} $`
                          : i.percent
                            ? ` · ${i.percent}%`
                            : ""}
                      </span>
                      <button
                        type="button"
                        disabled={busyPay === i.id}
                        className="text-[10px] text-[var(--scorp-gold)]"
                        onClick={() => void markPaid(i.id)}
                      >
                        Encaisser
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {data.inKind.length > 0 ? (
              <section>
                <h3 className="text-xs uppercase tracking-wide text-[var(--scorp-gold)]">Barter actif</h3>
                <ul className="mt-2 space-y-1 text-xs">
                  {data.inKind.map((b, idx) => (
                    <li key={`${b.title}-${idx}`}>
                      <span className="text-white">{b.title}</span>
                      <span className="text-[var(--scorp-muted)]"> · {b.quotaLabel}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <QuickInteractionBar
              organizationId={data.org.id}
              compact
              initialLogs={data.logs.map((l) => ({
                id: l.id,
                kind: l.kind,
                summary: l.summary,
                createdAt: l.createdAt,
                authorName: l.authorName,
              }))}
              onLogged={() => void load()}
            />

            {data.threads.length > 0 ? (
              <section>
                <h3 className="text-xs uppercase tracking-wide text-[var(--scorp-muted)]">Inbox récent</h3>
                <ul className="mt-2 space-y-1 text-xs">
                  {data.threads.map((t) => (
                    <li key={t.id}>
                      <Link href={`/portal/inbox/${t.id}`} className="scorp-link">
                        {t.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <Link href={data.dossierHref} className="scorp-link inline-block text-xs">
              Ouvrir le dossier complet
            </Link>
          </div>
        )}
      </aside>
    </div>,
    document.body,
  );
}