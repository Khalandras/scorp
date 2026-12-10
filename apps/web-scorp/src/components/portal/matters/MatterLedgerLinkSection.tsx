import Link from "next/link";
import { linkLedgerVehicleToMatter } from "@/app/actions";

export function MatterLedgerLinkSection({
  matterId,
  ledgerGateOpen,
}: {
  matterId: string;
  ledgerGateOpen: boolean;
}) {
  return (
    <section className="portal-card portal-card--holo p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg text-[var(--scorp-gold)]">Registre</h2>
        {ledgerGateOpen ? (
          <Link
            href={`/ledger?matterId=${encodeURIComponent(matterId)}`}
            className="text-xs text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
          >
            Ouvrir le registre
          </Link>
        ) : (
          <Link href="/ledger/unlock" className="text-xs text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]">
            Déverrouiller le registre
          </Link>
        )}
      </div>
      <p className="mt-2 text-sm text-[var(--scorp-muted)]">
        {ledgerGateOpen
          ? "Lier un véhicule connu au dossier (plaque)."
          : "Le registre interne est verrouillé. Déverrouillez-le pour lier un véhicule à ce dossier."}
      </p>
      {ledgerGateOpen ? (
        <form action={linkLedgerVehicleToMatter.bind(null, matterId)} className="mt-3 flex gap-2 text-sm">
          <input name="plate" placeholder="Plaque" className="font-mono uppercase" required />
          <button type="submit" className="rounded bg-[var(--scorp-gold)] px-3 py-1 text-xs text-black">
            Lier
          </button>
        </form>
      ) : null}
    </section>
  );
}