import Link from "next/link";
import { notFound } from "next/navigation";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { assertMatterAccess, canViewAllMatters } from "@/lib/matter-access";
import { requireMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";

export default async function MatterBriefingPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireMinRole(SiteRole.ASSISTANT);
  const { id } = await params;
  if (!canViewAllMatters(user)) notFound();
  await assertMatterAccess(user, id);

  const matter = await scorpDb.matter.findUnique({
    where: { id },
    include: {
      clientRecord: true,
      events: { orderBy: { occurredAt: "desc" }, take: 8 },
      charges: { where: { retained: true } },
      assignments: { include: { user: { include: { profile: true } } } },
    },
  });
  if (!matter) notFound();

  const lead = matter.assignments.find((a) => a.role === "LEAD");
  const leadName = lead?.user.profile?.displayName ?? "—";
  const clientName = matter.clientRecord?.displayName ?? "—";

  return (
    <PortalPageFrame
      title={`${matter.number} · ${matter.title}`}
      kicker="Briefing"
      subtitle={
        <>
          Client : {clientName} · Avocat référent : {leadName}
        </>
      }
    >
      <Link href={`/portal/matters/${id}`} className="text-xs scorp-link">
        ← Retour au dossier
      </Link>
      <div className="mt-6 max-w-3xl space-y-4">
        <section>
          <h2 className="text-lg text-[var(--scorp-gold)]">Chefs retenus</h2>
          <ul className="mt-2 list-disc pl-5 text-sm text-[var(--scorp-text)]">
            {matter.charges.length === 0 ? (
              <li>—</li>
            ) : (
              matter.charges.map((c) => <li key={c.id}>{c.label}</li>)
            )}
          </ul>
        </section>
        <section>
          <h2 className="text-lg text-[var(--scorp-gold)]">Timeline récente</h2>
          <ul className="mt-2 space-y-2 text-sm text-[var(--scorp-text)]">
            {matter.events.map((e) => (
              <li key={e.id}>
                <span className="text-[var(--scorp-muted)]">
                  {new Date(e.occurredAt).toLocaleString("fr-FR")} ·
                </span>{" "}
                {e.label}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </PortalPageFrame>
  );
}