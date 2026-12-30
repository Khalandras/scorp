"use client";

import { AutoHeightIframe } from "@/components/portal/AutoHeightIframe";
import type { MandatPublicPreviewSummary } from "@/lib/engagements/engagement-mandat-public-summary";
import { useCallback, useEffect, useRef, useState } from "react";

export type MandatPublicPreviewMeta = {
  token: string;
  headline: string;
  documentTitle: string;
  templateId: string;
  reference: string;
  status: "DRAFT" | "NEGOTIATING" | "FINAL" | "VOID";
  updatedAtIso: string;
  shareUrl: string;
};

function formatUpdatedAt(iso: string): string {
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function MandatSummaryPanel({
  summary,
  htmlReady,
  onJump,
}: {
  summary: MandatPublicPreviewSummary;
  htmlReady: boolean;
  onJump: (sectionId: string) => void;
}) {
  function jumpSectionLabel(full: string): string {
    const numbered = full.match(/^(\d+)\.\s*(.+)/);
    if (numbered) return `${numbered[1]}. ${numbered[2].slice(0, 28)}${numbered[2].length > 28 ? "…" : ""}`;
    return full.length > 32 ? `${full.slice(0, 30)}…` : full;
  }

  return (
    <>
      <div className="mandat-public-preview__summary-grid">
        <div>
          <p className="mandat-public-preview__summary-dt">Total convenu</p>
          <p className="mandat-public-preview__summary-dd">{summary.totalLabel}</p>
        </div>
        <div>
          <p className="mandat-public-preview__summary-dt">Facturation</p>
          <p className="mandat-public-preview__summary-dd">{summary.billingLabel}</p>
        </div>
        {summary.durationLabel ? (
          <div>
            <p className="mandat-public-preview__summary-dt">Durée indicative</p>
            <p className="mandat-public-preview__summary-dd">{summary.durationLabel}</p>
          </div>
        ) : null}
      </div>
      {summary.missionExcerpt ? (
        <p className="mandat-public-preview__summary-mission">{summary.missionExcerpt}</p>
      ) : null}
      {summary.sections.length >= 3 ? (
        <div className="mandat-public-preview__jump">
          {summary.sections.map((section) => (
            <button
              key={section.id}
              type="button"
              className="mandat-public-preview__jump-btn"
              disabled={!htmlReady}
              onClick={() => onJump(section.id)}
            >
              {jumpSectionLabel(section.label)}
            </button>
          ))}
        </div>
      ) : null}
    </>
  );
}

export function EngagementMandatPublicPreview({
  meta,
  summary,
}: {
  meta: MandatPublicPreviewMeta;
  summary: MandatPublicPreviewSummary;
}) {
  const { token } = meta;
  const [html, setHtml] = useState<string | null>(null);
  const updatedAtRef = useRef<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copyHint, setCopyHint] = useState<string | null>(null);
  const isDraft = meta.status === "DRAFT" || meta.status === "NEGOTIATING";

  const load = useCallback(async (currentUpdatedAt?: string | null) => {
    try {
      const res = await fetch(`/api/public/engagement-preview/${encodeURIComponent(token)}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        setError("Lien expiré ou révoqué.");
        return;
      }
      const nextUpdatedAt = res.headers.get("X-Engagement-Updated-At");
      if (currentUpdatedAt && nextUpdatedAt && nextUpdatedAt === currentUpdatedAt) {
        return;
      }
      const body = await res.text();
      setHtml(body);
      updatedAtRef.current = nextUpdatedAt;
      setError(null);
    } catch {
      setError("Impossible de charger l'aperçu.");
    }
  }, [token]);

  useEffect(() => {
    void load(null);
    const id = window.setInterval(() => {
      void load(updatedAtRef.current);
    }, 3000);
    return () => window.clearInterval(id);
  }, [load]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(meta.shareUrl);
      setCopyHint("Lien copié.");
      window.setTimeout(() => setCopyHint(null), 2500);
    } catch {
      setCopyHint("Copie impossible sur ce navigateur.");
    }
  }

  function printDoc() {
    const frame = document.querySelector<HTMLIFrameElement>('iframe[title="Aperçu mandat"]');
    try {
      frame?.contentWindow?.print();
    } catch {
      window.print();
    }
  }

  function scrollToSection(sectionId: string) {
    const frame = document.querySelector<HTMLIFrameElement>('iframe[title="Aperçu mandat"]');
    const doc = frame?.contentDocument;
    const target = doc?.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    frame?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const stageBlock =
    error ? (
      <p className="text-sm text-red-300/90">{error}</p>
    ) : !html ? (
      <p className="text-sm text-[var(--scorp-muted)]">Chargement du mandat…</p>
    ) : (
      <div className={`mandat-public-preview__stage ${isDraft ? "mandat-public-preview__stage--draft" : ""}`}>
        <AutoHeightIframe
          title="Aperçu mandat"
          className="bg-white"
          srcDoc={html}
          sandbox=""
          minHeightPx={400}
        />
      </div>
    );

  return (
    <div className="space-y-3">
      <header className="space-y-2 border-b border-[var(--scorp-border)] pb-3">
        <p className="mandat-public-preview__kicker">{meta.documentTitle}</p>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="mandat-public-preview__title">{meta.headline}</h1>
            <p className="mandat-public-preview__meta">
              Réf. {meta.reference} · modèle {meta.templateId} · MAJ{" "}
              {formatUpdatedAt(meta.updatedAtIso)}
              {isDraft ? " · projet en cours (actualisation auto)" : ""}
            </p>
          </div>
          <span
            className={`mandat-public-preview__badge shrink-0 ${meta.status === "FINAL" ? "mandat-public-preview__badge--final" : ""}`}
          >
            {meta.status === "FINAL" ? "Validé" : "Brouillon"}
          </span>
        </div>
        <div className="mandat-public-preview__toolbar">
          <button type="button" className="mandat-public-preview__btn" onClick={() => void load(updatedAtRef.current)}>
            Actualiser
          </button>
          <button type="button" className="mandat-public-preview__btn" onClick={() => void copyLink()}>
            Copier le lien
          </button>
          <button type="button" className="mandat-public-preview__btn" onClick={printDoc} disabled={!html}>
            Imprimer
          </button>
          {copyHint ? <span className="text-xs text-[var(--scorp-muted)]">{copyHint}</span> : null}
        </div>
      </header>

      <details className="mandat-public-preview__summary-collapse lg:hidden">
        <summary className="mandat-public-preview__summary-collapse-title">Résumé du mandat</summary>
        <div className="mandat-public-preview__summary mt-2" aria-label="Résumé du mandat">
          <MandatSummaryPanel summary={summary} htmlReady={Boolean(html)} onJump={scrollToSection} />
        </div>
      </details>

      <div className="mandat-public-preview__body">
        <div className="mandat-public-preview__stage-col min-w-0">{stageBlock}</div>
        <aside
          className="mandat-public-preview__summary mandat-public-preview__summary--sidebar hidden lg:block"
          aria-label="Résumé du mandat"
        >
          <MandatSummaryPanel summary={summary} htmlReady={Boolean(html)} onJump={scrollToSection} />
        </aside>
      </div>

      <p className="text-xs leading-relaxed text-[var(--scorp-muted)]">
        Document établi dans le cadre du portail S·CORP. Ce lien ne remplace pas un conseil juridique personnalisé.
      </p>
    </div>
  );
}