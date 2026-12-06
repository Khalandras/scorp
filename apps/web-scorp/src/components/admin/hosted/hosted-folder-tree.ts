export type HostedFolderListItem = {
  id: string;
  name: string;
  parentId: string | null;
  sortOrder: number;
};

export type FolderNode = HostedFolderListItem & { children: FolderNode[] };

export function folderHref(folderId: string | null): string {
  if (!folderId) return "/admin/hosted";
  return `/admin/hosted?folder=${encodeURIComponent(folderId)}`;
}

export function buildFolderTree(folders: HostedFolderListItem[]): FolderNode[] {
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

export function folderBreadcrumb(
  folders: HostedFolderListItem[],
  currentFolderId: string | null,
): { id: string | null; name: string }[] {
  if (!currentFolderId) return [];
  const byId = new Map(folders.map((f) => [f.id, f]));
  const trail: { id: string | null; name: string }[] = [];
  let id: string | null = currentFolderId;
  while (id) {
    const f = byId.get(id);
    if (!f) break;
    trail.unshift({ id: f.id, name: f.name });
    id = f.parentId;
  }
  return trail;
}