import Link from "next/link";
import { scorpDb } from "@khalandras/db-scorp";

export async function RelationMapPanel({ clientRecordId }: { clientRecordId: string }) {
  const record = await scorpDb.clientRecord.findUnique({
    where: { id: clientRecordId },
    include: {
      matters: { select: { id: true, number: true, title: true }, take: 8 },
      employerOrganizations: { select: { id: true, displayName: true }, take: 8 },
    },
  });
  if (!record) return null;

  return (
    <section className="portal-card p-4">
      <h2 className="text-sm font-medium text-[var(--scorp-gold)]">Carte des liens</h2>
      <p className="mt-1 text-xs text-[var(--scorp-muted)]">{record.displayName}</p>
      <ul className="mt-3 space-y-1 text-sm">
        {record.employerOrganizations.map((o) => (
          <li key={o.id}>
            <Link href={`/portal/entreprise/${o.id}`} className="scorp-link">
              Org · {o.displayName}
            </Link>
          </li>
        ))}
        {record.matters.map((m) => (
          <li key={m.id}>
            <Link href={`/portal/matters/${m.id}`} className="scorp-link">
              {m.number} · {m.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}