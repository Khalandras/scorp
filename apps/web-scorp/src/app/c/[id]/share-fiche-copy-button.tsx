"use client";

export function ShareFicheCopyButton({ url }: { url: string }) {
  return (
    <button
      type="button"
      className="text-sm rounded border border-amber-800/40 bg-amber-50 px-3 py-1.5 text-amber-950 hover:bg-amber-100"
      onClick={() => void navigator.clipboard.writeText(url)}
    >
      Copier le lien JPEG fiche
    </button>
  );
}