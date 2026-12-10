import Link from "next/link";
import { notFound } from "next/navigation";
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

  return (
    <div className="min-h-screen bg-black px-6 py-10 text-white">
      <div className="mx-auto max-w-3xl">
        <Link href={`/portal/matters/${id}`} className="text-xs text-[var(--scorp-gold)]">
          ← Dossier
        </Link>
        <p className="mt-4 text-xs uppercase tracking-widest text-[var(--scorp-muted)]">Briefing</p>
        <h1 className="font-display mt-2 text-3xl">
          {matter.number} · {matter.title}
        </h1>
        <p className="mt-2 text-sm text-[var(--scorp-muted)]">
          Client : {matter.clientRecord?.displayName ?? "—"} · Lead :{" "}
          {lead?.user.profile?.displayName ?? "—"}
        </p>
        <h2 className="mt-8 text-lg text-[var(--scorp-gold)]">Chefs retenus</h2>
        <ul className="mt-2 list-disc pl-5 text-sm">
          {matter.charges.length === 0 ? <li>—</li> : matter.charges.map((c) => <li key={c.id}>{c.label}</li>)}
        </ul>
        <h2 className="mt-8 text-lg text-[var(--scorp-gold)]">Timeline récente</h2>
        <ul className="mt-2 space-y-2 text-sm">
          {matter.events.map((e) => (
            <li key={e.id}>
              <span className="text-[var(--scorp-muted)]">
                {new Date(e.occurredAt).toLocaleString("fr-FR")} ·
              </span>{" "}
              {e.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}