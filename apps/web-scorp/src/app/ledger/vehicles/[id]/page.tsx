import Link from "next/link";
import { notFound } from "next/navigation";
import { addSighting, uploadLedgerAttachment } from "@/app/actions";
import { LedgerPageBody } from "@/components/ledger/LedgerPageBody";
import { LedgerRedactedNotes } from "@/components/ledger/LedgerRedactedNotes";
import { LedgerPasteUpload } from "@/components/LedgerPasteUpload";
import { requireLedger, requireMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";
import { hasLedgerGateCookie } from "@/lib/ledger-gate";
import { redirect } from "next/navigation";

export default async function VehiclePage({ params }: { params: Promise<{ id: string }> }) {
  await requireMinRole(SiteRole.ASSISTANT);
  await requireLedger();
  if (!(await hasLedgerGateCookie())) redirect("/ledger/unlock");
  const { id } = await params;
  const vehicle = await scorpDb.ledgerVehicle.findUnique({
    where: { id },
    include: { owner: true, sightings: { orderBy: { occurredAt: "desc" }, take: 30 } },
  });
  const attachments = await scorpDb.attachment.findMany({
    where: { parentType: "vehicle", parentId: id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  if (!vehicle) notFound();

  return (
    <LedgerPageBody>
    <div className="ledger-order-panel mx-auto max-w-3xl px-4 py-10">
      <Link href="/ledger" className="text-sm scorp-link">
        Grand Livre
      </Link>
      <h1 className="mt-4 font-mono text-3xl text-white">{vehicle.plateDisplay}</h1>
      {vehicle.notes ? <LedgerRedactedNotes text={vehicle.notes} code="VEHICLE" /> : null}
      {vehicle.owner && (
        <p className="mt-2 text-sm">
          Propriétaire :{" "}
          <Link href={`/ledger/persons/${vehicle.owner.id}`} className="scorp-link">
            {vehicle.owner.displayName}
          </Link>
        </p>
      )}
      <section className="mt-8">
        <h2 className="text-sm text-[var(--scorp-muted)]">Journal</h2>
        <ul className="mt-2 space-y-2 text-sm">
          {vehicle.sightings.map((s) => (
            <li key={s.id} className="border-l border-[var(--ledger-accent)] pl-3">
              {s.occurredAt.toLocaleString("fr-FR")} · {s.freeText}
            </li>
          ))}
        </ul>
        <form action={addSighting} className="mt-4 flex flex-col gap-2">
          <input type="hidden" name="vehicleId" value={vehicle.id} />
          <textarea name="freeText" rows={3} placeholder="Vu à…" required />
          <button type="submit" className="self-start text-sm scorp-link">
            Ajouter une entrée
          </button>
        </form>
      </section>
      <section className="mt-8">
        <h2 className="text-sm text-[var(--scorp-muted)]">Pièces</h2>
        <ul className="mt-2 space-y-1 text-xs text-[var(--scorp-muted)]">
          {attachments.map((a) => (
            <li key={a.id}>
              {a.mimeType} · {a.createdAt.toLocaleString("fr-FR")}
            </li>
          ))}
        </ul>
        <LedgerPasteUpload action={uploadLedgerAttachment} parentType="vehicle" parentId={vehicle.id} />
      </section>
    </div>
    </LedgerPageBody>
  );
}
