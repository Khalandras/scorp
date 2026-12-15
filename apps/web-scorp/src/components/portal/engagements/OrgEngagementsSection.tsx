import Link from "next/link";
import { canEditEngagement } from "@/lib/engagements/engagement-access";
import type { MatterAccessUser } from "@/lib/matter-access";
import { scorpDb } from "@khalandras/db-scorp";

function engagementStatusLabel(status: string): string {
  switch (status) {
    case "DRAFT":
      return "Brouillon";
    case "NEGOTIATING":
      return "Négociation";
    case "FINAL":
      return "Validé";
    case "VOID":
      return "Annulé";
    default:
      return status;
  }
}

export async function OrgEngagementsSection({
  organizationId,
  user,
  displayName,
  readOnly = false,
}: {
  organizationId: string;
  user: MatterAccessUser;
  displayName: string;
  readOnly?: boolean;
}) {
  const rows = await scorpDb.clientEngagement.findMany({
    where: { organizationId },
    orderBy: { updatedAt: "desc" },
    take: 10,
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

  return (
    <section className="portal-card space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg text-white">Mandats cabinet</h2>
        {readOnly ? null : (
          <Link
            href={`/portal/tools/contracts?tab=unassigned`}
            className="scorp-btn-primary scorp-focus-ring inline-flex text-sm"
          >
            Nouveau mandat
          </Link>
        )}
      </div>
      <p className="text-xs text-[var(--scorp-muted)]">Mandats d&apos;honoraires liés à {displayName}.</p>
      {visible.length === 0 ? (
        <p className="text-sm text-[var(--scorp-muted)]">Aucun mandat pour cette structure.</p>
      ) : (
        <ul className="divide-y divide-[var(--scorp-border)] text-sm">
          {visible.map((e) => (
            <li key={e.id} className="py-2">
              <Link
                href={`/portal/tools/engagements/${e.id}`}
                className="flex flex-wrap justify-between gap-2 text-white hover:underline"
              >
                <span>{e.title}</span>
                <span className="text-xs text-[var(--scorp-muted)]">
                  {engagementStatusLabel(e.status)} · {new Date(e.updatedAt).toLocaleDateString("fr-FR")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {visible.length > 0 ? (
        <Link
          href={`/portal/tools/contracts/org/${encodeURIComponent(organizationId)}?tab=mandats`}
          className="text-xs text-[var(--scorp-gold)] underline"
        >
          Voir tout dans le dossier
        </Link>
      ) : null}
    </section>
  );
}