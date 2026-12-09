import Link from "next/link";
import { canEditEngagement } from "@/lib/engagements/engagement-access";
import type { MatterAccessUser } from "@/lib/matter-access";
import { scorpDb } from "@khalandras/db-scorp";

export async function MatterEngagementsSection({
  matterId,
  user,
}: {
  matterId: string;
  user: MatterAccessUser;
}) {
  const matter = await scorpDb.matter.findUnique({
    where: { id: matterId },
    select: { id: true, organizationId: true },
  });

  const rows = await scorpDb.clientEngagement.findMany({
    where: { matterId },
    orderBy: { updatedAt: "desc" },
    take: 20,
    select: {
      id: true,
      title: true,
      status: true,
      templateId: true,
      updatedAt: true,
      createdByUserId: true,
    },
  });

  const visible = rows.filter((r) => canEditEngagement(user, r));

  const newMandateQuery = new URLSearchParams({
    matterId,
    template: "enterprise_mandate",
  });
  if (matter?.organizationId) {
    newMandateQuery.set("orgId", matter.organizationId);
  }
  const newMandateHref = `/portal/tools/engagements?${newMandateQuery.toString()}`;

  if (!matter) return null;

  return (
    <section className="portal-card space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-white">Conventions</h2>
        <Link href={newMandateHref} className="text-xs text-[var(--scorp-gold)] underline">
          Nouveau mandat cabinet
        </Link>
      </div>
      {visible.length === 0 ? (
        <p className="text-xs text-[var(--scorp-muted)]">Aucun mandat rattaché à cette affaire.</p>
      ) : null}
      <ul className="divide-y divide-[var(--scorp-border)] text-sm">
        {visible.map((e) => (
          <li key={e.id} className="py-2">
            <Link
              href={`/portal/tools/engagements/${e.id}`}
              className="flex flex-wrap justify-between gap-2 text-white hover:underline"
            >
              <span>{e.title}</span>
              <span className="text-xs text-[var(--scorp-muted)]">
                {e.status} · {e.templateId}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}