import { AdminNav } from "@/components/admin/AdminNav";
import { PortalCyberEffects } from "@/components/portal/PortalCyberEffects";
import { PortalShell } from "@/components/portal/PortalShell";
import { loadAdminNavCounts } from "@/lib/admin/load-admin-nav-counts";
import { requireStaff } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireStaff();
  const counts = await loadAdminNavCounts();

  return (
    <PortalCyberEffects>
      <PortalShell>
        <AdminNav counts={counts} />
        {children}
      </PortalShell>
    </PortalCyberEffects>
  );
}