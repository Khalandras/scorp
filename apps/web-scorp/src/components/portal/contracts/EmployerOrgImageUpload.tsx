"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

const checkerBg =
  "linear-gradient(45deg, #2a2d35 25%, transparent 25%), linear-gradient(-45deg, #2a2d35 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #2a2d35 75%), linear-gradient(-45deg, transparent 75%, #2a2d35 75%)";

type Kind = "logo" | "signature";

export function EmployerOrgImageUpload({
  orgId,
  kind,
  hasImage,
  previewUrl,
  hint,
  fieldName,
  accept = "image/png,image/jpeg,image/webp",
  chooseLabel,
  onRemove,
  removeLabel = "Supprimer",
}: {
  orgId: string;
  kind: Kind;
  hasImage: boolean;
  previewUrl?: string | null;
  hint: string;
  fieldName: string;
  accept?: string;
  chooseLabel: string;
  onRemove?: () => Promise<void>;
  removeLabel?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endpoint = `/api/portal/employer-orgs/${orgId}/${kind}`;

  const upload = useCallback(
    async (file: File) => {
      setBusy(true);
      setError(null);
      const form = new FormData();
      form.set(fieldName, file);
      const res = await fetch(endpoint, { method: "POST", body: form });
      setBusy(false);
      if (!res.ok) {
        setError("Upload refusé (image, max 500 Ko).");
        return;
      }
      router.refresh();
    },
    [endpoint, fieldName, router],
  );

  async function handlePaste(e: React.ClipboardEvent) {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (!item.type.startsWith("image/")) continue;
      const blob = item.getAsFile();
      if (blob) {
        e.preventDefault();
        const ext = item.type.includes("png") ? "png" : item.type.includes("webp") ? "webp" : "jpg";
        const file = new File([blob], `${kind}-paste.${ext}`, { type: item.type });
        void upload(file);
        return;
      }
    }
  }

  return (
    <div
      className="mt-2 text-xs space-y-2 outline-none focus-within:ring-1 focus-within:ring-[var(--scorp-gold)]/30 rounded"
      tabIndex={0}
      onPaste={handlePaste}
    >
      <span className="text-[var(--scorp-muted)]">{hint}</span>
      {previewUrl && hasImage ? (
        <div
          className="rounded border border-white/10 p-2 max-w-xs"
          style={{
            backgroundColor: "#1a1c22",
            backgroundImage: checkerBg,
            backgroundSize: "12px 12px",
            backgroundPosition: "0 0, 0 6px, 6px -6px, -6px 0",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={previewUrl} alt="" className="max-h-[72px] w-full object-contain" />
        </div>
      ) : null}
      <p className="text-[10px] text-[var(--scorp-muted)]">Coller une image depuis le presse-papiers (Ctrl+V) dans cette zone.</p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="cursor-pointer rounded border border-white/15 px-2 py-1 text-white hover:bg-white/5">
          {busy ? "…" : chooseLabel}
          <input
            type="file"
            accept={accept}
            className="hidden"
            disabled={busy}
            onChange={(ev) => {
              const f = ev.target.files?.[0];
              if (f) void upload(f);
              ev.target.value = "";
            }}
          />
        </label>
        {hasImage && onRemove ? (
          <button
            type="button"
            disabled={busy}
            className="rounded border border-white/15 px-2 py-1 text-white/80 hover:bg-white/5"
            onClick={() => {
              setBusy(true);
              setError(null);
              void onRemove()
                .catch(() => setError("Suppression refusée."))
                .finally(() => setBusy(false));
            }}
          >
            {removeLabel}
          </button>
        ) : null}
      </div>
      {error ? <p className="text-red-300">{error}</p> : null}
    </div>
  );
}