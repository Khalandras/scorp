import Link from "next/link";
import { notFound } from "next/navigation";
import { uploadLedgerAttachment } from "@/app/actions";
import { LedgerPageBody } from "@/components/ledger/LedgerPageBody";
import { LedgerRedactedNotes } from "@/components/ledger/LedgerRedactedNotes";
import { LedgerPasteUpload } from "@/components/LedgerPasteUpload";
import { requireLedger, requireMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";
import { hasLedgerGateCookie } from "@/lib/ledger-gate";
import { redirect } from "next/navigation";

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  await requireMinRole(SiteRole.ASSISTANT);
  await requireLedger();
  if (!(await hasLedgerGateCookie())) redirect("/ledger/unlock");
  const { id } = await params;
  const person = await scorpDb.ledgerPerson.findUnique({
    where: { id },
    include: {
      vehicles: true,
      sightings: { orderBy: { occurredAt: "desc" }, take: 20 },
    },
  });
  if (!person) notFound();
  const attachments = await scorpDb.attachment.findMany({
    where: { parentType: "person", parentId: id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return (
    <LedgerPageBody>
    <div className="ledger-order-panel mx-auto max-w-3xl px-4 py-10">
      <Link href="/ledger" className="text-sm scorp-link">
        Grand Livre
      </Link>
      <h1 className="mt-4 text-2xl text-white">{person.displayName}</h1>
      {person.isZachary && <p className="text-sm text-amber-600">Statut : non établi</p>}
      {person.notes ? <LedgerRedactedNotes text={person.notes} code="PERSON" /> : null}
      {person.vehicles.length > 0 && (
        <section className="mt-6">
          <h2 className="text-sm text-[var(--scorp-muted)]">Véhicules liés</h2>
          <ul className="mt-2 text-sm">
            {person.vehicles.map((v) => (
              <li key={v.id}>
                <Link href={`/ledger/vehicles/${v.id}`} className="scorp-link font-mono">
                  {v.plateDisplay}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="mt-8">
        <h2 className="text-sm text-[var(--scorp-muted)]">Pièces</h2>
        <ul className="mt-2 space-y-1 text-xs text-[var(--scorp-muted)]">
          {attachments.map((a) => (
            <li key={a.id}>
              {a.mimeType} · {a.createdAt.toLocaleString("fr-FR")}
            </li>
          ))}
        </ul>
        <LedgerPasteUpload action={uploadLedgerAttachment} parentType="person" parentId={person.id} />
      </section>
    </div>
    </LedgerPageBody>
  );
}
