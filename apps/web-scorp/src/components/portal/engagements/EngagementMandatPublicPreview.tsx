"use client";

import { AutoHeightIframe } from "@/components/portal/AutoHeightIframe";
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

export function EngagementMandatPublicPreview({ meta }: { meta: MandatPublicPreviewMeta }) {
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

  return (
    <div className="space-y-4">
      <header className="space-y-3 border-b border-[var(--scorp-border)] pb-4">
        <p className="mandat-public-preview__kicker">{meta.documentTitle}</p>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h1 className="mandat-public-preview__title">{meta.headline}</h1>
            <p className="mandat-public-preview__meta">
              Réf. {meta.reference} · modèle {meta.templateId}
              <br />
              Dernière mise à jour : {formatUpdatedAt(meta.updatedAtIso)}
              {isDraft ? (
                <>
                  <br />
                  Projet en cours : l&apos;aperçu se met à jour automatiquement.
                </>
              ) : null}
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

      {error ? (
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
            minHeightPx={560}
          />
        </div>
      )}

      <p className="text-xs leading-relaxed text-[var(--scorp-muted)]">
        Document établi dans le cadre du portail S·CORP. Ce lien ne remplace pas un conseil juridique personnalisé.
      </p>
    </div>
  );
}