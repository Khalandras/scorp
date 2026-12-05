import { AdminHostedAssetPanel } from "@/components/admin/AdminHostedAssetPanel";
import { AdminNav } from "@/components/admin/AdminNav";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { facadeAdminHosted } from "@/content/facade";
import { scorpPublicBaseUrl } from "@/lib/scorp-public-url";
import { requireStaff } from "@/lib/session";
import { scorpDb } from "@khalandras/db-scorp";

export default async function AdminHostedPage() {
  await requireStaff();
  const publicBaseUrl = scorpPublicBaseUrl();

  const rows = await scorpDb.hostedAsset.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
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
    createdAt: r.createdAt.toISOString(),
    uploaderName:
      r.uploadedBy.profile?.displayName ?? (r.uploadedBy.discordUsername || "Staff"),
  }));

  return (
    <PortalPageFrame title={facadeAdminHosted.pageTitle} kicker="Administration">
      <AdminNav />
      <AdminHostedAssetPanel assets={assets} publicBaseUrl={publicBaseUrl} />
    </PortalPageFrame>
  );
}