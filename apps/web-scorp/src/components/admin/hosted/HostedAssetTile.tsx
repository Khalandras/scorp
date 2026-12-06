"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { facadeAdminHosted } from "@/content/facade";
import { hostedAssetPublicPath } from "@/lib/hosted-asset/hosted-asset-url";
import { HOSTED_ASSET_DRAG_MIME } from "@/lib/hosted-asset/extract-clipboard-image";
import type { HostedAssetListItem } from "@/components/admin/hosted/hosted-types";
import { formatHostedBytes } from "@/components/admin/hosted/hosted-types";

const btnSm =
  "inline-flex items-center justify-center rounded border border-[var(--scorp-border)] px-2 py-1 text-[11px] text-[var(--scorp-gold)] transition-colors hover:border-[var(--scorp-gold)]/40 hover:bg-[var(--scorp-gold)]/5";

export function HostedAssetTile({
  asset,
  selected,
  highlighted,
  absoluteUrl,
  markdown,
  onSelect,
  onCopyLink,
  onCopyMarkdown,
  linkCopied,
  markdownCopied,
}: {
  asset: HostedAssetListItem;
  selected: boolean;
  highlighted: boolean;
  absoluteUrl: string;
  markdown: string;
  onSelect: () => void;
  onCopyLink: () => void;
  onCopyMarkdown: () => void;
  linkCopied: boolean;
  markdownCopied: boolean;
}) {
  const ref = useRef<HTMLLIElement>(null);
  const title = asset.label || asset.originalName || asset.id;
  const publicPath = hostedAssetPublicPath(asset.id);

  useEffect(() => {
    if (highlighted) ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [highlighted]);

  return (
    <li
      ref={ref}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(HOSTED_ASSET_DRAG_MIME, asset.id);
        e.dataTransfer.setData("text/plain", asset.id);
        e.dataTransfer.effectAllowed = "move";
      }}
      className={`group relative cursor-pointer rounded border transition-colors ${
        selected
          ? "border-[var(--scorp-gold)] ring-1 ring-[var(--scorp-gold)]/30"
          : highlighted
            ? "border-[var(--scorp-gold)] bg-[var(--scorp-gold)]/10"
            : "border-[var(--portal-border)] hover:border-[var(--scorp-gold)]/35"
      }`}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      role="button"
      tabIndex={0}
    >
      <div className="relative aspect-square overflow-hidden rounded-t bg-black/40">
        <Image
          src={publicPath}
          alt=""
          fill
          unoptimized
          className="object-contain"
          sizes="(max-width: 640px) 50vw, 20vw"
        />
        <div className="absolute inset-0 flex items-end justify-center gap-1 bg-gradient-to-t from-black/80 to-transparent p-2 opacity-0 transition-opacity group-hover:opacity-100">
          <button
            type="button"
            className={btnSm}
            onClick={(e) => {
              e.stopPropagation();
              onCopyLink();
            }}
          >
            {linkCopied ? facadeAdminHosted.copied : facadeAdminHosted.copyLinkShort}
          </button>
          <button
            type="button"
            className={btnSm}
            onClick={(e) => {
              e.stopPropagation();
              onCopyMarkdown();
            }}
          >
            {markdownCopied ? facadeAdminHosted.copied : facadeAdminHosted.copyMarkdownShort}
          </button>
          <a
            href={absoluteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={btnSm}
            onClick={(e) => e.stopPropagation()}
          >
            {facadeAdminHosted.openImage}
          </a>
        </div>
      </div>
      <div className="px-2 py-1.5">
        <p className="truncate text-xs text-white">{title}</p>
        <p className="text-[10px] text-[var(--scorp-muted)]">{formatHostedBytes(asset.byteSize)}</p>
      </div>
    </li>
  );
}