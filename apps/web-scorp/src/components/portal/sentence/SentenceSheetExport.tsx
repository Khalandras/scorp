"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import type { SentenceComputeResult, SentenceLineInput } from "@/lib/legal/seven-sentence/types";
import type { ScenarioId } from "@/components/portal/sentence/sentence-workspace-types";
import { sentenceExportHelp } from "@/content/facade-sentence";

export function SentenceSheetExport({
  matterId,
  legalCorpusKey,
  lines,
  globalLawyer,
  scenarioId,
  result,
  disabled,
}: {
  matterId?: string;
  legalCorpusKey: string;
  lines: SentenceLineInput[];
  globalLawyer: boolean;
  scenarioId: ScenarioId;
  result: SentenceComputeResult | null;
  disabled: boolean;
}) {
  const [jpegUrl, setJpegUrl] = useState<string | null>(null);
  const [exportId, setExportId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(false);
  const [copied, setCopied] = useState(false);

  const generate = async () => {
    if (disabled || lines.length === 0) return;
    setLoading(true);
    setErr(false);
    try {
      const res = await fetch(`/api/portal/sentence/exports?corpus=${encodeURIComponent(legalCorpusKey)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines,
          globalLawyer,
          scenarioLabel: `Scénario ${scenarioId}`,
          matterId,
        }),
      });
      if (!res.ok) {
        setErr(true);
        return;
      }
      const data = (await res.json()) as { jpegUrl: string; exportId: string };
      setJpegUrl(data.jpegUrl);
      setExportId(data.exportId);
    } catch {
      setErr(true);
    } finally {
      setLoading(false);
    }
  };

  const copyLink = async () => {
    if (!jpegUrl) return;
    await navigator.clipboard.writeText(jpegUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-2 border-t border-[var(--portal-border)] pt-3">
      <p className="text-xs text-[var(--scorp-muted)]">{sentenceExportHelp} · 1200 px</p>
      <ExportActionsRow>
        <button
          type="button"
          disabled={disabled || loading}
          className="rounded border border-white/15 px-3 py-1.5 text-xs hover:border-[var(--scorp-gold)] disabled:opacity-50"
          onClick={() => void generate()}
        >
          {loading ? "Génération…" : "Générer JPEG"}
        </button>
        {jpegUrl ? (
          <>
            <button
              type="button"
              className="rounded border border-white/15 px-3 py-1.5 text-xs hover:border-[var(--scorp-gold)]"
              onClick={() => void copyLink()}
            >
              Copier lien JPEG
            </button>
            <a className="text-xs scorp-link" href={jpegUrl} target="_blank" rel="noreferrer">
              Ouvrir
            </a>
          </>
        ) : null}
        {copied ? <span className="text-xs text-green-400">Lien copié</span> : null}
        {err ? <span className="text-xs text-red-300">Raster indisponible</span> : null}
      </ExportActionsRow>
      {jpegUrl && result ? (
        <a href={jpegUrl} target="_blank" rel="noreferrer" className="block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${jpegUrl}?v=${exportId ?? "1"}`}
            alt="Aperçu simulation pénale"
            className="mt-2 max-h-48 w-full rounded border border-white/10 object-contain object-top"
          />
        </a>
      ) : null}
    </div>
  );
}

function ExportActionsRow({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2">{children}</div>;
}