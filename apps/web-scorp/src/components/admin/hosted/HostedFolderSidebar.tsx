"use client";

import Link from "next/link";
import { useState } from "react";
import { facadeAdminHosted } from "@/content/facade";
import {
  buildFolderTree,
  folderHref,
  type FolderNode,
  type HostedFolderListItem,
} from "@/components/admin/hosted/hosted-folder-tree";
import { readHostedAssetIdFromDataTransfer } from "@/lib/hosted-asset/extract-clipboard-image";

export function HostedFolderSidebar({
  folders,
  currentFolderId,
  pending,
  newFolderName,
  onNewFolderNameChange,
  onCreateFolder,
  renameFolderName,
  onRenameFolderNameChange,
  onRenameFolder,
  onDeleteFolder,
  onDropAssetOnFolder,
}: {
  folders: HostedFolderListItem[];
  currentFolderId: string | null;
  pending: boolean;
  newFolderName: string;
  onNewFolderNameChange: (v: string) => void;
  onCreateFolder: () => void;
  renameFolderName: string;
  onRenameFolderNameChange: (v: string) => void;
  onRenameFolder: () => void;
  onDeleteFolder: () => void;
  onDropAssetOnFolder: (assetId: string, folderId: string | null) => void;
}) {
  const tree = buildFolderTree(folders);
  const [dropTarget, setDropTarget] = useState<string | null>("__root__");

  function handleDrop(e: React.DragEvent, folderId: string | null) {
    e.preventDefault();
    setDropTarget(null);
    const assetId = readHostedAssetIdFromDataTransfer(e.dataTransfer);
    if (assetId) onDropAssetOnFolder(assetId, folderId);
  }

  return (
    <aside className="portal-card w-full shrink-0 p-3 lg:w-52 xl:w-56">
      <h2 className="font-display text-sm text-white">{facadeAdminHosted.foldersTitle}</h2>
      <p className="mt-1 text-[10px] text-[var(--scorp-muted)]">{facadeAdminHosted.dragToFolderHint}</p>

      <nav className="mt-2 space-y-0.5 text-sm">
        <FolderDropLink
          href={folderHref(null)}
          label={facadeAdminHosted.unclassified}
          active={currentFolderId === null}
          dropActive={dropTarget === "__root__"}
          onDragOver={(e) => {
            e.preventDefault();
            setDropTarget("__root__");
          }}
          onDragLeave={() => setDropTarget(null)}
          onDrop={(e) => handleDrop(e, null)}
        />
        <FolderTreeDrop
          nodes={tree}
          currentFolderId={currentFolderId}
          dropTarget={dropTarget}
          setDropTarget={setDropTarget}
          onDrop={handleDrop}
          depth={0}
        />
      </nav>

      <div className="mt-4 border-t border-[var(--portal-border)] pt-3">
        <p className="text-[10px] text-[var(--scorp-muted)]">{facadeAdminHosted.newFolder}</p>
        <div className="mt-1 flex gap-1">
          <input
            type="text"
            value={newFolderName}
            onChange={(e) => onNewFolderNameChange(e.target.value)}
            placeholder={facadeAdminHosted.folderNamePlaceholder}
            disabled={pending}
            className="min-w-0 flex-1 rounded border border-[var(--portal-border)] bg-transparent px-2 py-1 text-xs"
          />
          <button
            type="button"
            disabled={pending || !newFolderName.trim()}
            className="hosted-btn-sm scorp-btn-ghost shrink-0"
            onClick={onCreateFolder}
          >
            {facadeAdminHosted.createFolder}
          </button>
        </div>
      </div>

      {currentFolderId ? (
        <FolderManageBlock
          renameFolderName={renameFolderName}
          onRenameFolderNameChange={onRenameFolderNameChange}
          onRenameFolder={onRenameFolder}
          onDeleteFolder={onDeleteFolder}
          pending={pending}
        />
      ) : null}
    </aside>
  );
}

function FolderManageBlock(props: {
  renameFolderName: string;
  onRenameFolderNameChange: (v: string) => void;
  onRenameFolder: () => void;
  onDeleteFolder: () => void;
  pending: boolean;
}) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button
        type="button"
        className="hosted-btn-sm scorp-btn-ghost mt-2 w-full text-xs"
        onClick={() => setOpen(true)}
      >
        {facadeAdminHosted.folderManage}
      </button>
    );
  }
  return (
    <div className="mt-2 space-y-2 border-t border-[var(--portal-border)] pt-2">
      <input
        type="text"
        value={props.renameFolderName}
        onChange={(e) => props.onRenameFolderNameChange(e.target.value)}
        disabled={props.pending}
        className="w-full rounded border border-[var(--portal-border)] bg-transparent px-2 py-1 text-xs"
      />
      <div className="flex flex-wrap gap-1">
        <button
          type="button"
          disabled={props.pending || !props.renameFolderName.trim()}
          className="hosted-btn-sm scorp-btn-ghost"
          onClick={props.onRenameFolder}
        >
          {facadeAdminHosted.renameFolder}
        </button>
        <button
          type="button"
          disabled={props.pending}
          className="hosted-btn-sm scorp-btn-ghost text-red-300"
          onClick={props.onDeleteFolder}
        >
          {facadeAdminHosted.deleteFolder}
        </button>
        <button type="button" className="hosted-btn-sm scorp-btn-ghost" onClick={() => setOpen(false)}>
          {facadeAdminHosted.close}
        </button>
      </div>
    </div>
  );
}

function FolderDropLink({
  href,
  label,
  active,
  dropActive,
  onDragOver,
  onDragLeave,
  onDrop,
}: {
  href: string;
  label: string;
  active: boolean;
  dropActive: boolean;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
}) {
  return (
    <Link
      href={href}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`block rounded px-2 py-1.5 ${
        dropActive
          ? "border border-[var(--scorp-gold)] bg-[var(--scorp-gold)]/15"
          : active
            ? "bg-[var(--scorp-gold)]/15 text-[var(--scorp-gold)]"
            : "text-[var(--scorp-muted)] hover:text-white"
      }`}
    >
      {label}
    </Link>
  );
}

function FolderTreeDrop({
  nodes,
  currentFolderId,
  dropTarget,
  setDropTarget,
  onDrop,
  depth,
}: {
  nodes: FolderNode[];
  currentFolderId: string | null;
  dropTarget: string | null;
  setDropTarget: (id: string | null) => void;
  onDrop: (e: React.DragEvent, folderId: string | null) => void;
  depth: number;
}) {
  return (
    <>
      {nodes.map((n) => (
        <div key={n.id}>
          <Link
            href={folderHref(n.id)}
            onDragOver={(e) => {
              e.preventDefault();
              setDropTarget(n.id);
            }}
            onDragLeave={() => setDropTarget(null)}
            onDrop={(e) => onDrop(e, n.id)}
            className={`block rounded py-1 pr-2 ${
              dropTarget === n.id
                ? "border border-[var(--scorp-gold)] bg-[var(--scorp-gold)]/15 text-[var(--scorp-gold)]"
                : currentFolderId === n.id
                  ? "bg-[var(--scorp-gold)]/15 text-[var(--scorp-gold)]"
                  : "text-[var(--scorp-muted)] hover:text-white"
            }`}
            style={{ paddingLeft: `${8 + depth * 10}px` }}
          >
            {n.name}
          </Link>
          {n.children.length > 0 ? (
            <FolderTreeDrop
              nodes={n.children}
              currentFolderId={currentFolderId}
              dropTarget={dropTarget}
              setDropTarget={setDropTarget}
              onDrop={onDrop}
              depth={depth + 1}
            />
          ) : null}
        </div>
      ))}
    </>
  );
}