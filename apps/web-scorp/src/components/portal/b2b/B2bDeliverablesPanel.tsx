"use client";

import { useState } from "react";
import { facadePortalB2b } from "@/content/facade";
import { DeliverableJpegPanel } from "@/components/portal/DeliverableJpegPanel";
import {
  publicB2bFullStackedUrl,
  publicB2bSharePageUrl,
  publicB2bSheetPageUrl,
} from "@/lib/b2b/b2b-render-storage";

type Props = {
  agreementId: string;
  status: string;
  sheetPageCount?: number | null;
  printerUrl?: string | null;
  showHtmlPreview?: boolean;
};

export function B2bDeliverablesPanel({
  agreementId,
  status,
  sheetPageCount,
  printerUrl: initialPrinterUrl = null,
  showHtmlPreview = false,
}: Props) {
  const [count, setCount] = useState(sheetPageCount ?? 0);
  const [printerUrl, setPrinterUrl] = useState<string | null>(initialPrinterUrl);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const shareUrl = publicB2bSharePageUrl(agreementId);
  const publicFull = publicB2bFullStackedUrl(agreementId);
  async function regen() {
    if (status !== "ACTIVE") {
      setMessage(facadePortalB2b.deliverablesNeedActive);
      return;
    }
    setBusy(true);
    setMessage(null);
    const res = await fetch(`/api/portal/b2b/agreements/${agreementId}/regenerate-deliverables`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMessage(facadePortalB2b.deliverablesFailed);
      return;
    }
    if (typeof data.pageCount === "number") setCount(data.pageCount);
    if (typeof data.printerUrl === "string") setPrinterUrl(data.printerUrl);
    setMessage(facadePortalB2b.deliverablesDone);
  }

  async function copyShare() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setMessage(facadePortalB2b.shareLinkCopied);
    } catch {
      setMessage(shareUrl);
    }
  }

  return (
    <section className="portal-card space-y-3 p-4">
      <h2 className="text-sm font-medium text-white">{facadePortalB2b.deliverablesTitle}</h2>
      <p className="text-xs text-[var(--scorp-muted)]">{facadePortalB2b.deliverablesLead}</p>
      {status === "ACTIVE" ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" className="scorp-btn-secondary text-sm" onClick={() => void copyShare()}>
            {facadePortalB2b.copyShareLinkButton}
          </button>
          <a href={shareUrl} className="scorp-link text-sm" target="_blank" rel="noreferrer">
            {facadePortalB2b.openSharePage}
          </a>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {showHtmlPreview ? (
          <a
            href={`/api/portal/b2b/agreements/${agreementId}/preview`}
            className="scorp-btn-secondary text-sm"
            target="_blank"
            rel="noreferrer"
          >
            Aperçu HTML
          </a>
        ) : null}
        <button type="button" className="scorp-btn-secondary text-sm" disabled={busy} onClick={() => void regen()}>
          {busy ? "Génération…" : facadePortalB2b.regenerateJpegButton}
        </button>
      </div>
      {count > 0 && status === "ACTIVE" ? (
        <div className="space-y-3">
          <DeliverableJpegPanel
            title="JPEG empilé · convention"
            printerUrl={printerUrl}
            publicJpegUrl={publicFull}
            onCopied={(which) =>
              setMessage(
                which === "printer" ? "Lien imprimante copié." : "Lien JPEG copié.",
              )
            }
          />
          <div className="grid gap-2 sm:grid-cols-2">
            {Array.from({ length: count }, (_, i) => (
              <a
                key={i}
                href={publicB2bSheetPageUrl(agreementId, i + 1)}
                target="_blank"
                rel="noreferrer"
                className="scorp-link text-xs"
              >
                JPEG page {i + 1}
              </a>
            ))}
          </div>
        </div>
      ) : count > 0 ? (
        <p className="text-xs text-[var(--scorp-muted)]">{facadePortalB2b.deliverablesNeedActive}</p>
      ) : null}
      {message ? <p className="text-xs text-[var(--scorp-muted)]">{message}</p> : null}
    </section>
  );
}