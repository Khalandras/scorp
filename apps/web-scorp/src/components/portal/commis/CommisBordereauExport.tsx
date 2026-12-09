"use client";

import { useState } from "react";
import { usePortalExportOverlay } from "@/components/motion/PortalMotionPrimitives";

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
  const overlay = usePortalExportOverlay();
  const [jpegUrl, setJpegUrl] = useState<string | null>(null);
  const [printerUrl, setPrinterUrl] = useState<string | null>(null);
  const [exportId, setExportId] = useState<string | null>(null);
  const [busy, setBusy] = useState<"jpeg" | "html" | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState<"printer" | "full" | null>(null);

  async function run(format: "jpeg" | "html") {
    setBusy(format);
    setErr(null);
    if (format === "jpeg") overlay.show("Génération du bordereau JPEG…");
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
        const data = (await res.json()) as {
          jpegUrl: string;
          exportId: string;
          printerUrl?: string | null;
        };
        setJpegUrl(data.jpegUrl);
        setPrinterUrl(data.printerUrl ?? null);
        setExportId(data.exportId);
        if (!data.printerUrl) {
          setErr("Lien imprimante indisponible. Utilisez le lien complet ou régénérez.");
        }
        return;
      }
      const html = await res.text();
      const w = window.open("", "_blank");
      if (w) {
        w.document.write(html);
        w.document.close();
      }
    } finally {
      setBusy(null);
      overlay.hide();
    }
  }

  async function copyPrinterLink() {
    if (!printerUrl) return;
    await navigator.clipboard.writeText(printerUrl);
    setCopied("printer");
    setTimeout(() => setCopied(null), 2000);
  }

  async function copyFullLink() {
    if (!jpegUrl) return;
    await navigator.clipboard.writeText(jpegUrl);
    setCopied("full");
    setTimeout(() => setCopied(null), 2000);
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
        {printerUrl || jpegUrl ? (
          <>
            <p className="w-full text-[10px] text-[var(--scorp-muted)]">
              Collez l&apos;URL entière dans le champ imprimante. Lien court recommandé.
            </p>
            {printerUrl ? (
              <button type="button" className="text-xs scorp-link" onClick={() => void copyPrinterLink()}>
                Copier lien imprimante
              </button>
            ) : null}
            {jpegUrl ? (
              <>
                <button type="button" className="text-xs scorp-link" onClick={() => void copyFullLink()}>
                  Copier lien complet (Discord)
                </button>
                <a className="text-xs scorp-link" href={jpegUrl} target="_blank" rel="noreferrer">
                  Ouvrir JPEG
                </a>
              </>
            ) : null}
          </>
        ) : null}
        {copied === "printer" ? <span className="text-xs text-green-400">Lien imprimante copié</span> : null}
        {copied === "full" ? <span className="text-xs text-green-400">Lien complet copié</span> : null}
      </div>
      {err ? <p className="text-xs text-red-400">{err}</p> : null}
      {printerUrl ? (
        <div className="space-y-1">
          <label className="text-[10px] text-[var(--scorp-muted)]">
            Lien imprimante ({printerUrl.length} caractères)
          </label>
          <input
            readOnly
            className="w-full font-mono text-[10px] text-white"
            value={printerUrl}
            onFocus={(e) => e.target.select()}
          />
        </div>
      ) : null}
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