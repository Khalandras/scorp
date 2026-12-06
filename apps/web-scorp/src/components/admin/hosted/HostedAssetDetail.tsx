"use client";

import Image from "next/image";
import { facadeAdminHosted } from "@/content/facade";
import { hostedAssetPublicPath } from "@/lib/hosted-asset/hosted-asset-url";
import type { HostedAssetListItem } from "@/components/admin/hosted/hosted-types";
import { formatHostedBytes } from "@/components/admin/hosted/hosted-types";

type FolderOption = { id: string | null; label: string };

export function HostedAssetDetail({
  asset,
  absoluteUrl,
  markdown,
  folderOptions,
  linkCopied,
  markdownCopied,
  onSaveLabel,
  onMoveFolder,
  onCopyLink,
  onCopyMarkdown,
  onDelete,
}: {
  asset: HostedAssetListItem | null;
  absoluteUrl: string;
  markdown: string;
  folderOptions: FolderOption[];
  linkCopied: boolean;
  markdownCopied: boolean;
  onSaveLabel: (label: string) => void;
  onMoveFolder: (folderId: string | null) => void;
  onCopyLink: () => void;
  onCopyMarkdown: () => void;
  onDelete: () => void;
}) {
  if (!asset) {
    return (
      <aside className="portal-card hidden w-80 shrink-0 p-4 lg:block">
        <p className="text-sm text-[var(--scorp-muted)]">{facadeAdminHosted.selectAssetHint}</p>
      </aside>
    );
  }

  const title = asset.label || asset.originalName || asset.id;
  const publicPath = hostedAssetPublicPath(asset.id);

  return (
    <aside className="portal-card w-full shrink-0 p-4 lg:w-80">
      <h2 className="font-display text-sm text-white">{facadeAdminHosted.detailTitle}</h2>
      <div className="relative mt-3 aspect-square overflow-hidden rounded border border-[var(--portal-border)] bg-black/40">
        <Image src={publicPath} alt="" fill unoptimized className="object-contain" sizes="320px" />
      </div>
      <p className="mt-2 text-sm text-white">{title}</p>
      <p className="mt-1 text-xs text-[var(--scorp-muted)]">
        {formatHostedBytes(asset.byteSize)} · {asset.uploaderName}
      </p>
      <p className="text-xs text-[var(--scorp-muted)]">
        {new Date(asset.createdAt).toLocaleString("fr-FR")} · {asset.source}
      </p>

      <label className="mt-3 block text-xs text-[var(--scorp-muted)]">
        {facadeAdminHosted.labelOptional}
        <input
          key={asset.id}
          type="text"
          defaultValue={asset.label ?? ""}
          className="mt-1 w-full rounded border border-[var(--portal-border)] bg-transparent px-2 py-1.5 text-sm"
          onBlur={(e) => {
            const v = e.target.value.trim();
            if (v !== (asset.label ?? "")) onSaveLabel(v);
          }}
        />
      </label>

      <label className="mt-3 block text-xs text-[var(--scorp-muted)]">
        {facadeAdminHosted.moveTo}
        <select
          className="mt-1 w-full rounded border border-[var(--portal-border)] bg-transparent px-2 py-1.5 text-sm"
          value={asset.folderId ?? ""}
          onChange={(e) => {
            const v = e.target.value;
            onMoveFolder(v || null);
          }}
        >
          {folderOptions.map((o) => (
            <option key={o.id ?? "none"} value={o.id ?? ""}>
              {o.label}
            </option>
          ))}
        </select>
      </label>

      <p className="mt-3 break-all font-mono text-[10px] text-[var(--scorp-muted)]">{absoluteUrl}</p>

      <div className="mt-3 flex flex-wrap gap-2">
        <a href={absoluteUrl} target="_blank" rel="noopener noreferrer" className="hosted-btn-sm scorp-btn-ghost">
          {facadeAdminHosted.openImage}
        </a>
        <button type="button" className="hosted-btn-sm scorp-btn-ghost" onClick={onCopyLink}>
          {linkCopied ? facadeAdminHosted.copied : facadeAdminHosted.copyLink}
        </button>
        <button type="button" className="hosted-btn-sm scorp-btn-ghost" onClick={onCopyMarkdown}>
          {markdownCopied ? facadeAdminHosted.copied : facadeAdminHosted.copyMarkdown}
        </button>
        <button type="button" className="hosted-btn-sm scorp-btn-ghost text-red-300" onClick={onDelete}>
          {facadeAdminHosted.delete}
        </button>
      </div>
    </aside>
  );
}