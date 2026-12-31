import Link from "next/link";
import { redirect } from "next/navigation";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { ClientsListWorkspace } from "@/components/portal/clients/ClientsListWorkspace";
import { isStaffMatterUser } from "@/lib/matter-access";
import { requireUser } from "@/lib/session";
import { scorpDb } from "@khalandras/db-scorp";

export default async function ClientsIndexPage() {
  const { user } = await requireUser();
  if (!isStaffMatterUser(user)) redirect("/portal");

  const records = await scorpDb.clientRecord.findMany({
    take: 200,
    orderBy: { displayName: "asc" },
    select: {
      id: true,
      displayName: true,
      phoneRp: true,
      employerOrganizations: {
        take: 1,
        where: { status: "ACTIVE" },
        select: { displayName: true },
      },
    },
  });

  const rows = records.map((r) => ({
    id: r.id,
    displayName: r.displayName,
    phone: r.phoneRp ?? null,
    organizationName: r.employerOrganizations[0]?.displayName ?? null,
  }));

  return (
    <PortalPageFrame title="Clients" kicker="Cabinet" headingLayout="inline">
      <ClientsListWorkspace clients={rows} />
      <p className="mt-6 text-xs text-[var(--scorp-muted)]">
        <Link href="/portal/matters" className="scorp-link">
          Retour aux affaires
        </Link>
      </p>
    </PortalPageFrame>
  );
}