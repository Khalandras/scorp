"use client";

import { AutoHeightIframe } from "@/components/portal/AutoHeightIframe";
import { useEffect, useRef, useState } from "react";

export function EngagementMandatPreviewFrame({ token }: { token: string }) {
  const [html, setHtml] = useState<string | null>(null);
  const updatedAtRef = useRef<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load(currentUpdatedAt?: string | null) {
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
  }

  useEffect(() => {
    void load(null);
    const id = window.setInterval(() => {
      void load(updatedAtRef.current);
    }, 3000);
    return () => window.clearInterval(id);
  }, [token]);

  if (error) {
    return <p className="text-sm text-red-800">{error}</p>;
  }

  if (!html) {
    return <p className="text-sm text-neutral-600">Chargement du mandat…</p>;
  }

  return (
    <AutoHeightIframe
      title="Aperçu mandat"
      className="rounded border border-white/15 bg-white shadow-lg"
      srcDoc={html}
      sandbox=""
      minHeightPx={560}
    />
  );
}