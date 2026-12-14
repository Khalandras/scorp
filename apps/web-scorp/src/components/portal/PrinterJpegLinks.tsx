"use client";

type Props = {
  printerUrl: string | null;
  jpegUrl: string | null;
  hint?: string;
  onCopied?: (which: "printer" | "full") => void;
};

export function PrinterJpegLinks({ printerUrl, jpegUrl, hint, onCopied }: Props) {
  if (!printerUrl && !jpegUrl) return null;

  return (
    <div className="space-y-2 text-xs">
      <p className="text-[10px] leading-relaxed text-[var(--scorp-muted)]">
        {hint ??
          "Collez l'URL entière (https://…) dans le champ imprimante. Lien court recommandé."}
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
        {jpegUrl ? (
          <>
            <button
              type="button"
              className="rounded border border-white/15 px-2 py-1 text-white hover:bg-white/5"
              onClick={() =>
                void navigator.clipboard.writeText(jpegUrl).then(() => onCopied?.("full"))
              }
            >
              Copier lien JPEG public
            </button>
            <a className="scorp-link self-center" href={jpegUrl} target="_blank" rel="noreferrer">
              Ouvrir JPEG
            </a>
          </>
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
      {jpegUrl && !printerUrl ? (
        <input
          readOnly
          className="w-full rounded border border-[var(--scorp-border)] bg-black/30 px-2 py-1 font-mono text-[10px] text-white"
          value={jpegUrl}
          onFocus={(e) => e.target.select()}
        />
      ) : null}
    </div>
  );
}