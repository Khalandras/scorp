import { AdminHostedAssetPanel } from "@/components/admin/AdminHostedAssetPanel";
import { AdminNav } from "@/components/admin/AdminNav";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { facadeAdminHosted } from "@/content/facade";
import { scorpPublicBaseUrl } from "@/lib/scorp-public-url";
import { requireStaff } from "@/lib/session";
import { scorpDb } from "@khalandras/db-scorp";

export default async function AdminHostedPage({
  searchParams,
}: {
  searchParams: Promise<{ folder?: string }>;
}) {
  await requireStaff();
  const publicBaseUrl = scorpPublicBaseUrl();
  const { folder: folderParam } = await searchParams;

  let currentFolderId: string | null = null;
  const folderTrim = folderParam?.trim();
  if (folderTrim) {
    const exists = await scorpDb.hostedFolder.findUnique({
      where: { id: folderTrim },
      select: { id: true },
    });
    if (exists) currentFolderId = exists.id;
  }

  const folderRows = await scorpDb.hostedFolder.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, parentId: true, sortOrder: true },
  });

  const rows = await scorpDb.hostedAsset.findMany({
    where: { folderId: currentFolderId },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      uploadedBy: { include: { profile: true } },
    },
  });

  const assets = rows.map((r) => ({
    id: r.id,
    label: r.label,
    originalName: r.originalName,
    mimeType: r.mimeType,
    byteSize: r.byteSize,
    source: r.source,
    folderId: r.folderId,
    createdAt: r.createdAt.toISOString(),
    uploaderName:
      r.uploadedBy.profile?.displayName ?? (r.uploadedBy.discordUsername || "Staff"),
  }));

  return (
    <PortalPageFrame title={facadeAdminHosted.pageTitle} kicker="Administration">
      <AdminNav />
      <AdminHostedAssetPanel
        assets={assets}
        folders={folderRows}
        currentFolderId={currentFolderId}
        publicBaseUrl={publicBaseUrl}
      />
    </PortalPageFrame>
  );
}