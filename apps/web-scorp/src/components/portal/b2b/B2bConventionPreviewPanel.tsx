"use client";

import { AutoHeightIframe } from "@/components/portal/AutoHeightIframe";
import { useCallback, useEffect, useState } from "react";

export function B2bConventionPreviewPanel({ agreementId }: { agreementId?: string | null }) {
  const [html, setHtml] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!agreementId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/portal/b2b/agreements/${agreementId}/preview`);
      if (!res.ok) {
        setError("Aperçu indisponible. Enregistrez le brouillon.");
        setHtml("");
        return;
      }
      setHtml(await res.text());
    } catch {
      setError("Réseau indisponible.");
    } finally {
      setLoading(false);
    }
  }, [agreementId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!agreementId) {
    return (
      <p className="text-xs text-[var(--scorp-muted)]">
        Enregistrez le brouillon pour afficher l&apos;aperçu du projet de convention.
      </p>
    );
  }

  return (
    <section className="portal-card space-y-2 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-white">Aperçu convention</h3>
        <button type="button" className="scorp-link text-xs" onClick={() => void load()}>
          Actualiser
        </button>
      </div>
      {loading ? <p className="text-xs text-[var(--scorp-muted)]">Chargement…</p> : null}
      {error ? <p className="text-xs text-red-300/90">{error}</p> : null}
      {html ? (
        <AutoHeightIframe
          title="Aperçu convention"
          srcDoc={html}
          className="rounded border border-[var(--portal-border)] bg-white"
        />
      ) : null}
    </section>
  );
}