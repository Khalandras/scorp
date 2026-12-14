"use client";

type Props = {
  title?: string;
  subtitle?: string;
  emphasized?: boolean;
  printerUrl: string | null;
  publicJpegUrl: string | null;
  previewHref?: string | null;
  hint?: string;
  onCopied?: (which: "printer" | "jpeg") => void;
};

export function DeliverableJpegPanel({
  title,
  subtitle,
  emphasized,
  printerUrl,
  publicJpegUrl,
  previewHref,
  hint,
  onCopied,
}: Props) {
  if (!printerUrl && !publicJpegUrl) return null;

  const openHref = previewHref ?? publicJpegUrl ?? printerUrl;

  return (
    <div
      className={`space-y-2 rounded border p-3 text-xs ${
        emphasized ? "border-[var(--scorp-gold)]/45 bg-white/[0.03]" : "border-[var(--scorp-border)]"
      }`}
    >
      {title ? <p className="text-sm font-medium text-white">{title}</p> : null}
      {subtitle ? <p className="text-[var(--scorp-muted)]">{subtitle}</p> : null}
      <p className="text-[10px] leading-relaxed text-[var(--scorp-muted)]">
        {hint ??
          "Collez l'URL complète qui commence par https:// dans l'imprimante. Lien court recommandé."}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {printerUrl ? (
          <button
            type="button"
            className="rounded border border-[var(--scorp-gold)]/40 px-2 py-1 text-white hover:bg-white/5"
            onClick={() =>
              void navigator.clipboard.writeText(printerUrl).then(() => onCopied?.("printer"))
            }
          >
            Copier lien imprimante
          </button>
        ) : null}
        {publicJpegUrl ? (
          <button
            type="button"
            className="rounded border border-white/15 px-2 py-1 text-white hover:bg-white/5"
            onClick={() =>
              void navigator.clipboard.writeText(publicJpegUrl).then(() => onCopied?.("jpeg"))
            }
          >
            Copier lien JPEG
          </button>
        ) : null}
        {openHref ? (
          <a className="scorp-link self-center" href={openHref} target="_blank" rel="noreferrer">
            Ouvrir JPEG
          </a>
        ) : null}
      </div>
      {printerUrl ? (
        <div className="space-y-1">
          <label className="text-[10px] text-[var(--scorp-muted)]">
            Lien imprimante ({printerUrl.length} caractères)
          </label>
          <input
            readOnly
            className="w-full rounded border border-[var(--scorp-border)] bg-black/30 px-2 py-1 font-mono text-[10px] text-white"
            value={printerUrl}
            onFocus={(e) => e.target.select()}
          />
        </div>
      ) : null}
      {publicJpegUrl && !printerUrl ? (
        <input
          readOnly
          className="w-full rounded border border-[var(--scorp-border)] bg-black/30 px-2 py-1 font-mono text-[10px] text-white"
          value={publicJpegUrl}
          onFocus={(e) => e.target.select()}
        />
      ) : null}
    </div>
  );
}

/** @deprecated Utiliser DeliverableJpegPanel */
export function PrinterJpegLinks({
  printerUrl,
  jpegUrl,
  hint,
  onCopied,
}: {
  printerUrl: string | null;
  jpegUrl: string | null;
  hint?: string;
  onCopied?: (which: "printer" | "full") => void;
}) {
  return (
    <DeliverableJpegPanel
      printerUrl={printerUrl}
      publicJpegUrl={jpegUrl}
      hint={hint}
      onCopied={onCopied ? (w) => onCopied(w === "jpeg" ? "full" : w) : undefined}
    />
  );
}