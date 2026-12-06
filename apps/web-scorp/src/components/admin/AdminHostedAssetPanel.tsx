"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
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
import { facadeAdminHosted } from "@/content/facade";
import { hostedAssetAbsoluteUrl, hostedAssetPublicPath } from "@/lib/hosted-asset/hosted-asset-url";

export type HostedFolderListItem = {
  id: string;
  name: string;
  parentId: string | null;
  sortOrder: number;
};

export type HostedAssetListItem = {
  id: string;
  label: string | null;
  originalName: string | null;
  mimeType: string;
  byteSize: number;
  source: string;
  folderId: string | null;
  createdAt: string;
  uploaderName: string;
};

function formatBytes(n: number): string {
  if (n < 1024) return `${n} o`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} Ko`;
  return `${(n / (1024 * 1024)).toFixed(1)} Mo`;
}

function folderHref(folderId: string | null): string {
  if (!folderId) return "/admin/hosted";
  return `/admin/hosted?folder=${encodeURIComponent(folderId)}`;
}

type FolderNode = HostedFolderListItem & { children: FolderNode[] };

function buildFolderTree(folders: HostedFolderListItem[]): FolderNode[] {
  const byId = new Map<string, FolderNode>();
  for (const f of folders) {
    byId.set(f.id, { ...f, children: [] });
  }
  const roots: FolderNode[] = [];
  for (const node of byId.values()) {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }
  const sortNodes = (list: FolderNode[]) => {
    list.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "fr"));
    for (const n of list) sortNodes(n.children);
  };
  sortNodes(roots);
  return roots;
}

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
  const [importUrl, setImportUrl] = useState("");
  const [importLabel, setImportLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedMarkdownId, setCopiedMarkdownId] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState("");
  const [renameFolderName, setRenameFolderName] = useState("");

  const folderTree = useMemo(() => buildFolderTree(folders), [folders]);
  const currentFolder = currentFolderId
    ? folders.find((f) => f.id === currentFolderId)
    : null;

  useEffect(() => {
    if (currentFolder) setRenameFolderName(currentFolder.name);
    else setRenameFolderName("");
  }, [currentFolder]);

  function refresh() {
    startTransition(() => router.refresh());
  }

  async function run(action: () => Promise<HostedAssetActionResult>, onSuccess?: (id?: string) => void) {
    setError(null);
    const r = await action();
    if (!r.ok) {
      setError(r.error);
      return;
    }
    if (r.id) {
      setHighlightId(r.id);
      window.setTimeout(() => setHighlightId(null), 4000);
    }
    onSuccess?.(r.id);
    refresh();
  }

  function folderIdField(fd: FormData) {
    if (currentFolderId) fd.set("folderId", currentFolderId);
  }

  async function submitFile(file: File, source: "FILE" | "PASTE") {
    const fd = new FormData();
    fd.set("file", file);
    fd.set("source", source);
    if (importLabel.trim()) fd.set("label", importLabel.trim());
    folderIdField(fd);
    await run(() => uploadHostedAssetFile(fd), () => setImportLabel(""));
  }

  const folderOptions = useMemo(() => {
    const opts: { id: string | null; label: string }[] = [
      { id: null, label: facadeAdminHosted.unclassified },
    ];
    for (const f of folders) {
      opts.push({ id: f.id, label: f.name });
    }
    return opts;
  }, [folders]);

  return (
    <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-start">
      <aside className="portal-card w-full shrink-0 p-4 lg:w-56 xl:w-64">
        <h2 className="font-display text-sm text-white">{facadeAdminHosted.foldersTitle}</h2>
        <nav className="mt-3 space-y-1 text-sm">
          <Link
            href={folderHref(null)}
            className={`block rounded px-2 py-1.5 ${
              currentFolderId === null
                ? "bg-[var(--scorp-gold)]/15 text-[var(--scorp-gold)]"
                : "text-[var(--scorp-muted)] hover:text-white"
            }`}
          >
            {facadeAdminHosted.unclassified}
          </Link>
          <FolderTreeLinks nodes={folderTree} currentFolderId={currentFolderId} depth={0} />
        </nav>

        <p className="mt-4 text-xs text-[var(--scorp-muted)]">{facadeAdminHosted.newFolder}</p>
        <form
          className="mt-2 flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData();
            fd.set("name", newFolderName);
            if (currentFolderId) fd.set("parentId", currentFolderId);
            void run(async () => {
              const r = await createHostedFolder(fd);
              if (r.ok) setNewFolderName("");
              return r;
            });
          }}
        >
          <input
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder={facadeAdminHosted.folderNamePlaceholder}
            disabled={pending}
            className="w-full rounded border border-[var(--portal-border)] bg-transparent px-2 py-1.5 text-xs"
          />
          <button type="submit" disabled={pending || !newFolderName.trim()} className="scorp-btn-ghost text-xs">
            {facadeAdminHosted.createFolder}
          </button>
        </form>

        {currentFolder ? (
          <div className="mt-4 border-t border-[var(--portal-border)] pt-4">
            <form
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData();
                fd.set("id", currentFolder.id);
                fd.set("name", renameFolderName);
                void run(() => renameHostedFolder(fd));
              }}
            >
              <input
                type="text"
                value={renameFolderName}
                onChange={(e) => setRenameFolderName(e.target.value)}
                disabled={pending}
                className="w-full rounded border border-[var(--portal-border)] bg-transparent px-2 py-1.5 text-xs"
              />
              <button type="submit" disabled={pending || !renameFolderName.trim()} className="scorp-btn-ghost text-xs">
                {facadeAdminHosted.renameFolder}
              </button>
            </form>
            <button
              type="button"
              disabled={pending}
              className="scorp-btn-ghost mt-2 text-xs text-red-300"
              onClick={() => {
                if (!window.confirm(facadeAdminHosted.deleteFolderConfirm)) return;
                const fd = new FormData();
                fd.set("id", currentFolder.id);
                void run(async () => {
                  const r = await deleteHostedFolder(fd);
                  if (r.ok) router.push("/admin/hosted");
                  return r;
                });
              }}
            >
              {facadeAdminHosted.deleteFolder}
            </button>
          </div>
        ) : null}
      </aside>

      <div className="min-w-0 flex-1 space-y-6">
        <section className="portal-card p-6">
          <h2 className="font-display text-lg text-white">Nouveau fichier</h2>
          {currentFolder ? (
            <p className="mt-1 text-xs text-[var(--scorp-muted)]">
              Dossier : <span className="text-white">{currentFolder.name}</span>
            </p>
          ) : (
            <p className="mt-1 text-xs text-[var(--scorp-muted)]">{facadeAdminHosted.unclassified}</p>
          )}
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">{facadeAdminHosted.pageLead}</p>

          <label className="mt-4 block text-xs text-[var(--scorp-muted)]">
            {facadeAdminHosted.labelOptional}
          </label>
          <input
            type="text"
            value={importLabel}
            onChange={(e) => setImportLabel(e.target.value)}
            className="mt-1 w-full max-w-md rounded border border-[var(--portal-border)] bg-transparent px-3 py-2 text-sm"
            disabled={pending}
          />

          <PasteZone
            disabled={pending}
            uploading={pending}
            onFile={(f) => void submitFile(f, "PASTE")}
          />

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
            {pending ? facadeAdminHosted.uploading : facadeAdminHosted.pickFile}
          </button>

          <form
            className="mt-6 flex flex-wrap items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData();
              fd.set("url", importUrl);
              if (importLabel.trim()) fd.set("label", importLabel.trim());
              folderIdField(fd);
              void run(() => importHostedAssetFromUrl(fd), () => {
                setImportUrl("");
                setImportLabel("");
              });
            }}
          >
            <UrlImportField
              label={facadeAdminHosted.importUrl}
              value={importUrl}
              onChange={setImportUrl}
              placeholder={facadeAdminHosted.urlPlaceholder}
              disabled={pending}
            />
            <button type="submit" disabled={pending || !importUrl.trim()} className="scorp-btn-primary text-sm">
              {pending ? facadeAdminHosted.uploading : facadeAdminHosted.importUrl}
            </button>
          </form>

          {error ? <p className="mt-4 text-sm text-red-400">{error}</p> : null}
        </section>

        <section className="portal-card p-6">
          <h2 className="font-display text-lg text-white">{facadeAdminHosted.libraryTitle}</h2>
          {assets.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--scorp-muted)]">{facadeAdminHosted.emptyList}</p>
          ) : (
            <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {assets.map((a) => {
                const publicPath = hostedAssetPublicPath(a.id);
                const absolute = hostedAssetAbsoluteUrl(a.id, publicBaseUrl);
                const title = a.label || a.originalName || a.id;
                const markdown = `![${title.replace(/]/g, "")}](${absolute})`;
                const highlighted = highlightId === a.id;
                return (
                  <li
                    key={a.id}
                    className={`rounded border p-3 transition-colors ${
                      highlighted
                        ? "border-[var(--scorp-gold)] bg-[var(--scorp-gold)]/10"
                        : "border-[var(--portal-border)]"
                    }`}
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded border border-[var(--portal-border)] bg-black/40">
                      <Image
                        src={publicPath}
                        alt=""
                        fill
                        unoptimized
                        className="object-contain"
                        sizes="(max-width: 640px) 100vw, 33vw"
                      />
                    </div>
                    <p className="mt-2 truncate text-sm text-white">{title}</p>
                    <p className="mt-0.5 text-xs text-[var(--scorp-muted)]">
                      {formatBytes(a.byteSize)} · {a.uploaderName}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--scorp-muted)]">
                      {new Date(a.createdAt).toLocaleString("fr-FR")}
                    </p>
                    <form
                      className="mt-2 flex gap-2"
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
                        className="min-w-0 flex-1 rounded border border-[var(--portal-border)] bg-transparent px-2 py-1 text-xs"
                      />
                      <button type="submit" className="scorp-btn-ghost shrink-0 text-xs">
                        {facadeAdminHosted.saveLabel}
                      </button>
                    </form>
                    <form
                      className="mt-2 flex flex-wrap items-center gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const fd = new FormData(e.currentTarget);
                        fd.set("assetId", a.id);
                        const dest = fd.get("folderId");
                        if (dest === "") fd.delete("folderId");
                        void run(() => moveHostedAssetToFolder(fd));
                      }}
                    >
                      <label className="sr-only" htmlFor={`move-${a.id}`}>
                        {facadeAdminHosted.moveTo}
                      </label>
                      <select
                        id={`move-${a.id}`}
                        name="folderId"
                        defaultValue={a.folderId ?? ""}
                        className="min-w-0 flex-1 rounded border border-[var(--portal-border)] bg-transparent px-2 py-1 text-xs"
                      >
                        {folderOptions.map((o) => (
                          <option key={o.id ?? "none"} value={o.id ?? ""}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                      <button type="submit" className="scorp-btn-ghost text-xs">
                        {facadeAdminHosted.move}
                      </button>
                    </form>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <a
                        href={absolute}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="scorp-btn-ghost text-xs"
                      >
                        {facadeAdminHosted.openImage}
                      </a>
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
                        className="scorp-btn-ghost text-xs"
                        onClick={() => {
                          void navigator.clipboard.writeText(markdown).then(() => {
                            setCopiedMarkdownId(a.id);
                            window.setTimeout(() => setCopiedMarkdownId(null), 2000);
                          });
                        }}
                      >
                        {copiedMarkdownId === a.id ? facadeAdminHosted.copied : facadeAdminHosted.copyMarkdown}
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
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function FolderTreeLinks({
  nodes,
  currentFolderId,
  depth,
}: {
  nodes: FolderNode[];
  currentFolderId: string | null;
  depth: number;
}) {
  return (
    <>
      {nodes.map((n) => (
        <div key={n.id}>
          <Link
            href={folderHref(n.id)}
            className={`block rounded py-1.5 pr-2 ${
              currentFolderId === n.id
                ? "bg-[var(--scorp-gold)]/15 text-[var(--scorp-gold)]"
                : "text-[var(--scorp-muted)] hover:text-white"
            }`}
            style={{ paddingLeft: `${8 + depth * 12}px` }}
          >
            {n.name}
          </Link>
          {n.children.length > 0 ? (
            <FolderTreeLinks nodes={n.children} currentFolderId={currentFolderId} depth={depth + 1} />
          ) : null}
        </div>
      ))}
    </>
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

function PasteZone({
  disabled,
  uploading,
  onFile,
}: {
  disabled: boolean;
  uploading: boolean;
  onFile: (file: File) => void;
}) {
  const [active, setActive] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  function pickImageFile(fileList: FileList | null | undefined) {
    const f = fileList?.[0];
    if (f && f.type.startsWith("image/")) onFile(f);
  }

  return (
    <div
      role="textbox"
      tabIndex={0}
      aria-label={facadeAdminHosted.pasteZone}
      className={`mt-4 rounded border border-dashed px-4 py-6 text-center text-sm transition-colors ${
        active || dragOver
          ? "border-[var(--scorp-gold)] text-[var(--scorp-gold)]"
          : "border-[var(--portal-border)] text-[var(--scorp-muted)]"
      }`}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        if (disabled) return;
        pickImageFile(e.dataTransfer.files);
      }}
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
      {uploading ? facadeAdminHosted.uploading : facadeAdminHosted.pasteZone}
    </div>
  );
}