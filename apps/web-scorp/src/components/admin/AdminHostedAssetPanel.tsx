"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import {
  deleteHostedAsset,
  importHostedAssetFromUrl,
  updateHostedAssetLabel,
  uploadHostedAssetFile,
  type HostedAssetActionResult,
} from "@/app/admin-hosted-actions";
import { facadeAdminHosted } from "@/content/facade";
import { hostedAssetAbsoluteUrl, hostedAssetPublicPath } from "@/lib/hosted-asset/hosted-asset-url";

export type HostedAssetListItem = {
  id: string;
  label: string | null;
  originalName: string | null;
  mimeType: string;
  byteSize: number;
  source: string;
  createdAt: string;
  uploaderName: string;
};

function formatBytes(n: number): string {
  if (n < 1024) return `${n} o`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} Ko`;
  return `${(n / (1024 * 1024)).toFixed(1)} Mo`;
}

export function AdminHostedAssetPanel({
  assets,
  publicBaseUrl,
}: {
  assets: HostedAssetListItem[];
  publicBaseUrl: string;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  function refresh() {
    startTransition(() => router.refresh());
  }

  async function run(action: () => Promise<HostedAssetActionResult>) {
    setError(null);
    const r = await action();
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setUrl("");
    refresh();
  }

  async function submitFile(file: File, source: "FILE" | "PASTE") {
    const fd = new FormData();
    fd.set("file", file);
    fd.set("source", source);
    if (label.trim()) fd.set("label", label.trim());
    await run(() => uploadHostedAssetFile(fd));
  }

  return (
    <div className="space-y-8">
      <section className="portal-card p-6">
        <h2 className="font-display text-lg text-white">Nouveau fichier</h2>
        <p className="mt-2 text-sm text-[var(--scorp-muted)]">{facadeAdminHosted.pageLead}</p>

        <label className="mt-4 block text-xs text-[var(--scorp-muted)]">{facadeAdminHosted.labelOptional}</label>
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          className="mt-1 w-full max-w-md rounded border border-[var(--portal-border)] bg-transparent px-3 py-2 text-sm"
          disabled={pending}
        />

        <PasteZone disabled={pending} onFile={(f) => void submitFile(f, "PASTE")} />

        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          disabled={pending}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void submitFile(f, "FILE");
          }}
        />
        <button
          type="button"
          disabled={pending}
          className="scorp-btn-ghost mt-3 text-sm"
          onClick={() => fileRef.current?.click()}
        >
          {facadeAdminHosted.pickFile}
        </button>

        <form
          className="mt-6 flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData();
            fd.set("url", url);
            if (label.trim()) fd.set("label", label.trim());
            void run(() => importHostedAssetFromUrl(fd));
          }}
        >
          <UrlImportField
            label={facadeAdminHosted.importUrl}
            value={url}
            onChange={setUrl}
            placeholder={facadeAdminHosted.urlPlaceholder}
            disabled={pending}
          />
          <button type="submit" disabled={pending || !url.trim()} className="scorp-btn-primary text-sm">
            {pending ? facadeAdminHosted.uploading : facadeAdminHosted.importUrl}
          </button>
        </form>

        {error ? <p className="mt-4 text-sm text-red-400">{error}</p> : null}
      </section>

      <section className="portal-card p-6">
        <h2 className="font-display text-lg text-white">Bibliothèque</h2>
        {assets.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--scorp-muted)]">{facadeAdminHosted.emptyList}</p>
        ) : (
          <ul className="mt-4 space-y-6">
            {assets.map((a) => {
              const publicPath = hostedAssetPublicPath(a.id);
              const absolute = hostedAssetAbsoluteUrl(a.id, publicBaseUrl);
              return (
                <li key={a.id} className="flex flex-wrap gap-4 border-b border-[var(--portal-border)] pb-6 last:border-0">
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded border border-[var(--portal-border)] bg-black/40">
                    <Image
                      src={publicPath}
                      alt=""
                      fill
                      unoptimized
                      className="object-contain"
                      sizes="96px"
                    />
                  </div>
                  <div className="min-w-[min(100%,240px)] flex-1">
                    <p className="text-sm text-white">{a.label || a.originalName || a.id}</p>
                    <p className="mt-1 text-xs text-[var(--scorp-muted)]">
                      {formatBytes(a.byteSize)} · {a.uploaderName} · {new Date(a.createdAt).toLocaleString("fr-FR")}
                    </p>
                    <p className="mt-1 break-all font-mono text-xs text-[var(--scorp-muted)]">{absolute}</p>
                    <form
                      className="mt-2 flex flex-wrap gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const fd = new FormData(e.currentTarget);
                        fd.set("id", a.id);
                        void run(() => updateHostedAssetLabel(fd));
                      }}
                    >
                      <input type="hidden" name="id" value={a.id} />
                      <input
                        name="label"
                        defaultValue={a.label ?? ""}
                        placeholder={facadeAdminHosted.labelOptional}
                        className="min-w-[12rem] flex-1 rounded border border-[var(--portal-border)] bg-transparent px-2 py-1 text-xs"
                      />
                      <button type="submit" className="scorp-btn-ghost text-xs">
                        {facadeAdminHosted.saveLabel}
                      </button>
                    </form>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="scorp-btn-ghost text-xs"
                        onClick={() => {
                          void navigator.clipboard.writeText(absolute).then(() => {
                            setCopiedId(a.id);
                            window.setTimeout(() => setCopiedId(null), 2000);
                          });
                        }}
                      >
                        {copiedId === a.id ? facadeAdminHosted.copied : facadeAdminHosted.copyLink}
                      </button>
                      <button
                        type="button"
                        className="scorp-btn-ghost text-xs text-red-300"
                        onClick={() => {
                          if (!window.confirm(facadeAdminHosted.deleteConfirm)) return;
                          const fd = new FormData();
                          fd.set("id", a.id);
                          void run(() => deleteHostedAsset(fd));
                        }}
                      >
                        {facadeAdminHosted.delete}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function UrlImportField({
  label,
  value,
  onChange,
  placeholder,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  disabled: boolean;
}) {
  return (
    <label className="block min-w-[min(100%,280px)] flex-1">
      <span className="text-xs text-[var(--scorp-muted)]">{label}</span>
      <input
        type="url"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className="mt-1 w-full rounded border border-[var(--portal-border)] bg-transparent px-3 py-2 text-sm"
      />
    </label>
  );
}

function PasteZone({ disabled, onFile }: { disabled: boolean; onFile: (file: File) => void }) {
  const [active, setActive] = useState(false);
  return (
    <div
      role="textbox"
      tabIndex={0}
      aria-label={facadeAdminHosted.pasteZone}
      className={`mt-4 rounded border border-dashed px-4 py-6 text-center text-sm transition-colors ${
        active
          ? "border-[var(--scorp-gold)] text-[var(--scorp-gold)]"
          : "border-[var(--portal-border)] text-[var(--scorp-muted)]"
      }`}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      onPaste={(e) => {
        if (disabled) return;
        for (const item of e.clipboardData?.items ?? []) {
          if (item.type.startsWith("image/")) {
            const file = item.getAsFile();
            if (file) {
              e.preventDefault();
              onFile(file);
              return;
            }
          }
        }
      }}
    >
      {facadeAdminHosted.pasteZone}
    </div>
  );
}