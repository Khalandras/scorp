import Link from "next/link";
import { linkLedgerVehicleToMatter } from "@/app/actions";
import { LedgerSubRosaLatch } from "@/components/portal/ledger/LedgerSubRosaLatch";

export function MatterLedgerLinkSection({
  matterId,
  ledgerAccess,
  ledgerGateOpen,
}: {
  matterId: string;
  ledgerAccess: boolean;
  ledgerGateOpen: boolean;
}) {
  if (!ledgerAccess) return null;

  if (!ledgerGateOpen) {
    return (
      <div className="flex justify-end">
        <LedgerSubRosaLatch />
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-2 border border-white/10 rounded px-3 py-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[11px] text-zinc-500">Liaison véhicule</p>
        <Link
          href={`/ledger?matterId=${encodeURIComponent(matterId)}`}
          className="font-mono text-[11px] text-zinc-600 transition-colors hover:text-amber-400/80"
        >
          SR · Dossier
        </Link>
      </div>
      <form action={linkLedgerVehicleToMatter.bind(null, matterId)} className="flex gap-2 text-sm">
        <input name="plate" placeholder="Plaque" className="font-mono uppercase" required />
        <button type="submit" className="rounded bg-[var(--scorp-gold)] px-3 py-1 text-xs text-black">
          Lier
        </button>
      </form>
    </div>
  );
}