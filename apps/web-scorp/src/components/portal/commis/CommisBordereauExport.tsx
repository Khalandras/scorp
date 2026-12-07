"use client";

import { useState } from "react";

export type BordereauExportBody = {
  weekStart?: string;
  weekFrom?: string;
  weekTo?: string;
  anonymized: boolean;
  baremeComparution?: number;
  baremePlea?: number;
  baremeProces?: number;
};

export function CommisBordereauExport({
  body,
  disabled,
}: {
  body: BordereauExportBody;
  disabled?: boolean;
}) {
  const [jpegUrl, setJpegUrl] = useState<string | null>(null);
  const [exportId, setExportId] = useState<string | null>(null);
  const [busy, setBusy] = useState<"jpeg" | "html" | "pdf" | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function run(format: "jpeg" | "html" | "pdf") {
    setBusy(format);
    setErr(null);
    try {
      const res = await fetch(`/api/portal/tools/commis-bordereau/export?format=${format}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        setErr(j.error === "empty" ? "Aucune ligne sur la période." : "Export impossible.");
        return;
      }
      if (format === "jpeg") {
        const data = (await res.json()) as { jpegUrl: string; exportId: string };
        setJpegUrl(data.jpegUrl);
        setExportId(data.exportId);
        return;
      }
      if (format === "html") {
        const html = await res.text();
        const w = window.open("", "_blank");
        if (w) {
          w.document.write(html);
          w.document.close();
        }
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const suffix = body.weekFrom && body.weekTo ? `${body.weekFrom}_a_${body.weekTo}` : body.weekStart ?? "semaine";
      a.download = `bordereau-commis-${suffix}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setBusy(null);
    }
  }

  async function copyLink() {
    if (!jpegUrl) return;
    await navigator.clipboard.writeText(jpegUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <button
          type="button"
          className="scorp-btn-primary px-3 py-1.5 text-xs"
          disabled={disabled || busy !== null}
          onClick={() => void run("jpeg")}
        >
          {busy === "jpeg" ? "JPEG…" : "Générer JPEG"}
        </button>
        <button
          type="button"
          className="rounded border border-[var(--scorp-border)] px-3 py-1.5 text-xs text-white"
          disabled={disabled || busy !== null}
          onClick={() => void run("html")}
        >
          {busy === "html" ? "Aperçu…" : "Aperçu HTML"}
        </button>
        <button
          type="button"
          className="rounded border border-[var(--scorp-border)] px-3 py-1.5 text-xs text-white"
          disabled={disabled || busy !== null}
          onClick={() => void run("pdf")}
        >
          {busy === "pdf" ? "PDF…" : "PDF"}
        </button>
        {jpegUrl ? (
          <>
            <p className="w-full text-[10px] text-[var(--scorp-muted)]">
              Le lien JPEG fonctionne hors portail (Discord, navigateur invité).
            </p>
            <button type="button" className="text-xs scorp-link" onClick={() => void copyLink()}>
              Copier lien JPEG
            </button>
            <a className="text-xs scorp-link" href={jpegUrl} target="_blank" rel="noreferrer">
              Ouvrir JPEG
            </a>
          </>
        ) : null}
        {copied ? <span className="text-xs text-green-400">Lien copié</span> : null}
      </div>
      {err ? <p className="text-xs text-red-400">{err}</p> : null}
      {jpegUrl ? (
        <a href={jpegUrl} target="_blank" rel="noreferrer" className="block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${jpegUrl}?v=${exportId ?? "1"}`}
            alt="Bordereau commis"
            className="mt-2 max-h-64 w-full rounded border border-white/10 object-contain object-top"
          />
        </a>
      ) : null}
    </div>
  );
}