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
  if (visible.length === 0) return null;

  return (
    <section className="portal-card space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-white">Conventions</h2>
        <Link
          href={`/portal/tools/engagements?template=penal_fee_agreement`}
          className="text-xs text-[var(--scorp-gold)] underline"
        >
          Nouvelle convention
        </Link>
      </div>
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