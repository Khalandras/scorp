"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  createHostedFolder,
  deleteHostedAsset,
  deleteHostedFolder,
  importHostedAssetFromUrl,
  moveHostedAssetToFolder,
  renameHostedFolder,
  updateHostedAssetLabel,
  uploadHostedAssetFile,
  type HostedAssetActionResult,
} from "@/app/admin-hosted-actions";
import { HostedAssetDetail } from "@/components/admin/hosted/HostedAssetDetail";
import { HostedAssetGrid } from "@/components/admin/hosted/HostedAssetGrid";
import { HostedFolderSidebar } from "@/components/admin/hosted/HostedFolderSidebar";
import { HostedImportBar } from "@/components/admin/hosted/HostedImportBar";
import {
  folderBreadcrumb,
  type HostedFolderListItem,
} from "@/components/admin/hosted/hosted-folder-tree";
import type { HostedAssetListItem } from "@/components/admin/hosted/hosted-types";
import { useHostedImagePaste } from "@/components/admin/hosted/use-hosted-image-paste";
import { facadeAdminHosted } from "@/content/facade";
import { hostedAssetAbsoluteUrl } from "@/lib/hosted-asset/hosted-asset-url";

export function AdminHostedAssetPanel({
  assets,
  folders,
  currentFolderId,
  publicBaseUrl,
}: {
  assets: HostedAssetListItem[];
  folders: HostedFolderListItem[];
  currentFolderId: string | null;
  publicBaseUrl: string;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [importUrl, setImportUrl] = useState("");
  const [importLabel, setImportLabel] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [copiedMarkdownId, setCopiedMarkdownId] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState("");
  const [renameFolderName, setRenameFolderName] = useState("");

  const currentFolder = currentFolderId ? folders.find((f) => f.id === currentFolderId) : null;
  const breadcrumb = useMemo(
    () => folderBreadcrumb(folders, currentFolderId),
    [folders, currentFolderId],
  );
  const selectedAsset = assets.find((a) => a.id === selectedId) ?? null;

  useEffect(() => {
    if (currentFolder) setRenameFolderName(currentFolder.name);
    else setRenameFolderName("");
  }, [currentFolder]);

  useEffect(() => {
    if (selectedId && !assets.some((a) => a.id === selectedId)) {
      setSelectedId(null);
    }
  }, [assets, selectedId]);

  function refresh() {
    startTransition(() => router.refresh());
  }

  async function run(
    action: () => Promise<HostedAssetActionResult>,
    onSuccess?: (id?: string) => void,
  ) {
    setImportError(null);
    const r = await action();
    if (!r.ok) {
      setImportError(r.error);
      return;
    }
    if (r.id) {
      setHighlightId(r.id);
      setSelectedId(r.id);
      window.setTimeout(() => setHighlightId(null), 4000);
    }
    onSuccess?.(r.id);
    refresh();
  }

  function folderIdField(fd: FormData) {
    if (currentFolderId) fd.set("folderId", currentFolderId);
  }

  const submitFile = useCallback(
    async (file: File, source: "FILE" | "PASTE") => {
      if (uploading) {
        setImportError(facadeAdminHosted.pasteBusy);
        return;
      }
      setUploading(true);
      const fd = new FormData();
      fd.set("file", file);
      fd.set("source", source);
      if (importLabel.trim()) fd.set("label", importLabel.trim());
      folderIdField(fd);
      try {
        await run(() => uploadHostedAssetFile(fd), () => setImportLabel(""));
      } finally {
        setUploading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uploading, importLabel, currentFolderId],
  );

  const onPasteFile = useCallback(
    (file: File) => void submitFile(file, "PASTE"),
    [submitFile],
  );

  useHostedImagePaste({
    enabled: true,
    uploading,
    onFile: onPasteFile,
    onPasteEmpty: () => setImportError(facadeAdminHosted.pasteNoImage),
    onPasteBusy: () => setImportError(facadeAdminHosted.pasteBusy),
  });

  const folderOptions = useMemo(() => {
    const opts: { id: string | null; label: string }[] = [
      { id: null, label: facadeAdminHosted.unclassified },
    ];
    for (const f of folders) opts.push({ id: f.id, label: f.name });
    return opts;
  }, [folders]);

  const currentFolderLabel = currentFolder?.name ?? facadeAdminHosted.unclassified;

  const detailAbsolute = selectedAsset
    ? hostedAssetAbsoluteUrl(selectedAsset.id, publicBaseUrl)
    : "";
  const detailTitle = selectedAsset
    ? selectedAsset.label || selectedAsset.originalName || selectedAsset.id
    : "";
  const detailMarkdown =
    selectedAsset && detailAbsolute
      ? `![${detailTitle.replace(/]/g, "")}](${detailAbsolute})`
      : "";

  return (
    <div className="hosted-library mt-6">
      <style>{`
        .hosted-library .hosted-btn-sm.scorp-btn-ghost {
          padding: 0.35rem 0.65rem;
          font-size: 0.75rem;
        }
      `}</style>

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        disabled={uploading}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void submitFile(f, "FILE");
        }}
      />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <HostedFolderSidebar
          folders={folders}
          currentFolderId={currentFolderId}
          pending={pending}
          newFolderName={newFolderName}
          onNewFolderNameChange={setNewFolderName}
          onCreateFolder={() => {
            const fd = new FormData();
            fd.set("name", newFolderName);
            if (currentFolderId) fd.set("parentId", currentFolderId);
            void run(async () => {
              const r = await createHostedFolder(fd);
              if (r.ok) setNewFolderName("");
              return r;
            });
          }}
          renameFolderName={renameFolderName}
          onRenameFolderNameChange={setRenameFolderName}
          onRenameFolder={() => {
            if (!currentFolderId) return;
            const fd = new FormData();
            fd.set("id", currentFolderId);
            fd.set("name", renameFolderName);
            void run(() => renameHostedFolder(fd));
          }}
          onDeleteFolder={() => {
            if (!currentFolderId) return;
            if (!window.confirm(facadeAdminHosted.deleteFolderConfirm)) return;
            const fd = new FormData();
            fd.set("id", currentFolderId);
            void run(async () => {
              const r = await deleteHostedFolder(fd);
              if (r.ok) router.push("/admin/hosted");
              return r;
            });
          }}
          onDropAssetOnFolder={(assetId, folderId) => {
            const fd = new FormData();
            fd.set("assetId", assetId);
            if (folderId) fd.set("folderId", folderId);
            void run(() => moveHostedAssetToFolder(fd));
          }}
        />

        <div className="min-w-0 flex-1 space-y-4">
          <HostedImportBar
            currentFolderLabel={currentFolderLabel}
            importLabel={importLabel}
            onImportLabelChange={setImportLabel}
            importUrl={importUrl}
            onImportUrlChange={setImportUrl}
            uploading={uploading}
            importError={importError}
            onFile={(f, src) => void submitFile(f, src)}
            onPickFile={() => fileRef.current?.click()}
            onImportUrl={() => {
              const fd = new FormData();
              fd.set("url", importUrl);
              if (importLabel.trim()) fd.set("label", importLabel.trim());
              folderIdField(fd);
              void run(() => importHostedAssetFromUrl(fd), () => {
                setImportUrl("");
                setImportLabel("");
              });
            }}
          />

          <section className="portal-card p-4">
            <nav className="mb-3 flex flex-wrap items-center gap-1 text-xs text-[var(--scorp-muted)]">
              <Link href="/admin/hosted" className="hover:text-[var(--scorp-gold)]">
                {facadeAdminHosted.breadcrumbRoot}
              </Link>
              {breadcrumb.map((crumb) => (
                <span key={crumb.id ?? "r"} className="flex items-center gap-1">
                  <span>/</span>
                  <Link
                    href={crumb.id ? `/admin/hosted?folder=${encodeURIComponent(crumb.id)}` : "/admin/hosted"}
                    className="hover:text-[var(--scorp-gold)]"
                  >
                    {crumb.name}
                  </Link>
                </span>
              ))}
            </nav>
            <h2 className="font-display text-sm text-white">{facadeAdminHosted.libraryTitle}</h2>

            <div className="mt-3">
              <HostedAssetGrid
                assets={assets}
                publicBaseUrl={publicBaseUrl}
                selectedId={selectedId}
                highlightId={highlightId}
                copiedLinkId={copiedLinkId}
                copiedMarkdownId={copiedMarkdownId}
                onSelect={setSelectedId}
                onCopyLink={(id, url) => {
                  void navigator.clipboard.writeText(url).then(() => {
                    setCopiedLinkId(id);
                    window.setTimeout(() => setCopiedLinkId(null), 2000);
                  });
                }}
                onCopyMarkdown={(id, md) => {
                  void navigator.clipboard.writeText(md).then(() => {
                    setCopiedMarkdownId(id);
                    window.setTimeout(() => setCopiedMarkdownId(null), 2000);
                  });
                }}
              />
            </div>

            <div className="mt-4 lg:hidden">
              {!selectedAsset ? (
                <p className="text-sm text-[var(--scorp-muted)]">{facadeAdminHosted.selectAssetHint}</p>
              ) : null}
              <HostedAssetDetail
                asset={selectedAsset}
                absoluteUrl={detailAbsolute}
                markdown={detailMarkdown}
                folderOptions={folderOptions}
                linkCopied={selectedId !== null && copiedLinkId === selectedId}
                markdownCopied={selectedId !== null && copiedMarkdownId === selectedId}
                onSaveLabel={(label) => {
                  if (!selectedAsset) return;
                  const fd = new FormData();
                  fd.set("id", selectedAsset.id);
                  fd.set("label", label);
                  void run(() => updateHostedAssetLabel(fd));
                }}
                onMoveFolder={(folderId) => {
                  if (!selectedAsset) return;
                  const fd = new FormData();
                  fd.set("assetId", selectedAsset.id);
                  if (folderId) fd.set("folderId", folderId);
                  void run(() => moveHostedAssetToFolder(fd));
                }}
                onCopyLink={() => {
                  void navigator.clipboard.writeText(detailAbsolute).then(() => {
                    if (selectedId) {
                      setCopiedLinkId(selectedId);
                      window.setTimeout(() => setCopiedLinkId(null), 2000);
                    }
                  });
                }}
                onCopyMarkdown={() => {
                  void navigator.clipboard.writeText(detailMarkdown).then(() => {
                    if (selectedId) {
                      setCopiedMarkdownId(selectedId);
                      window.setTimeout(() => setCopiedMarkdownId(null), 2000);
                    }
                  });
                }}
                onDelete={() => {
                  if (!selectedAsset) return;
                  if (!window.confirm(facadeAdminHosted.deleteConfirm)) return;
                  const fd = new FormData();
                  fd.set("id", selectedAsset.id);
                  void run(() => deleteHostedAsset(fd), () => setSelectedId(null));
                }}
              />
            </div>
          </section>
        </div>

        <div className="hidden lg:contents">
          <HostedAssetDetail
            asset={selectedAsset}
            absoluteUrl={detailAbsolute}
            markdown={detailMarkdown}
            folderOptions={folderOptions}
            linkCopied={selectedId !== null && copiedLinkId === selectedId}
            markdownCopied={selectedId !== null && copiedMarkdownId === selectedId}
            onSaveLabel={(label) => {
              if (!selectedAsset) return;
              const fd = new FormData();
              fd.set("id", selectedAsset.id);
              fd.set("label", label);
              void run(() => updateHostedAssetLabel(fd));
            }}
            onMoveFolder={(folderId) => {
              if (!selectedAsset) return;
              const fd = new FormData();
              fd.set("assetId", selectedAsset.id);
              if (folderId) fd.set("folderId", folderId);
              void run(() => moveHostedAssetToFolder(fd));
            }}
            onCopyLink={() => {
              void navigator.clipboard.writeText(detailAbsolute).then(() => {
                if (selectedId) {
                  setCopiedLinkId(selectedId);
                  window.setTimeout(() => setCopiedLinkId(null), 2000);
                }
              });
            }}
            onCopyMarkdown={() => {
              void navigator.clipboard.writeText(detailMarkdown).then(() => {
                if (selectedId) {
                  setCopiedMarkdownId(selectedId);
                  window.setTimeout(() => setCopiedMarkdownId(null), 2000);
                }
              });
            }}
            onDelete={() => {
              if (!selectedAsset) return;
              if (!window.confirm(facadeAdminHosted.deleteConfirm)) return;
              const fd = new FormData();
              fd.set("id", selectedAsset.id);
              void run(() => deleteHostedAsset(fd), () => setSelectedId(null));
            }}
          />
        </div>
      </div>
    </div>
  );
}