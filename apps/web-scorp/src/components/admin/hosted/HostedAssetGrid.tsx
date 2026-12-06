"use client";

import { facadeAdminHosted } from "@/content/facade";
import { hostedAssetAbsoluteUrl } from "@/lib/hosted-asset/hosted-asset-url";
import { HostedAssetTile } from "@/components/admin/hosted/HostedAssetTile";
import type { HostedAssetListItem } from "@/components/admin/hosted/hosted-types";

export function HostedAssetGrid({
  assets,
  publicBaseUrl,
  selectedId,
  highlightId,
  copiedLinkId,
  copiedMarkdownId,
  onSelect,
  onCopyLink,
  onCopyMarkdown,
}: {
  assets: HostedAssetListItem[];
  publicBaseUrl: string;
  selectedId: string | null;
  highlightId: string | null;
  copiedLinkId: string | null;
  copiedMarkdownId: string | null;
  onSelect: (id: string) => void;
  onCopyLink: (id: string, url: string) => void;
  onCopyMarkdown: (id: string, md: string) => void;
}) {
  if (assets.length === 0) {
    return <p className="text-sm text-[var(--scorp-muted)]">{facadeAdminHosted.emptyList}</p>;
  }

  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {assets.map((a) => {
        const absolute = hostedAssetAbsoluteUrl(a.id, publicBaseUrl);
        const title = a.label || a.originalName || a.id;
        const markdown = `![${title.replace(/]/g, "")}](${absolute})`;
        return (
          <HostedAssetTile
            key={a.id}
            asset={a}
            selected={selectedId === a.id}
            highlighted={highlightId === a.id}
            absoluteUrl={absolute}
            markdown={markdown}
            onSelect={() => onSelect(a.id)}
            onCopyLink={() => onCopyLink(a.id, absolute)}
            onCopyMarkdown={() => onCopyMarkdown(a.id, markdown)}
            linkCopied={copiedLinkId === a.id}
            markdownCopied={copiedMarkdownId === a.id}
          />
        );
      })}
    </ul>
  );
}