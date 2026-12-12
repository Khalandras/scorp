import Link from "next/link";
import { LedgerLockCoffreButton } from "@/components/ledger/LedgerLockCoffreButton";
import { OrderShellScan } from "@/components/ledger/OrderShellScan";

export function OrderShell({
  children,
  viewportLock = false,
  gateMode = false,
  meltShell = false,
  transitionActive = false,
  mapChrome = false,
}: {
  children: React.ReactNode;
  viewportLock?: boolean;
  gateMode?: boolean;
  meltShell?: boolean;
  transitionActive?: boolean;
  /** Carte /ledger : en-tête intégré au poste de commandement */
  mapChrome?: boolean;
}) {
  return (
    <OrderShellScan
      viewportLock={viewportLock}
      gateMode={gateMode}
      meltShell={meltShell}
      transitionActive={transitionActive}
    >
      {!gateMode && !mapChrome ? (
      <header className="border-b border-[var(--ledger-border)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
          <Link href="/portal" className="font-display text-lg text-[var(--ledger-text)]">
            Grand Livre<span className="text-[var(--ledger-accent)]">.</span>
          </Link>
          <nav className="flex gap-4 text-sm text-[var(--ledger-muted)]">
            <Link href="/ledger" className="hover:text-[var(--ledger-accent)]">
              Accueil
            </Link>
            <Link href="/ledger/unlock" className="hover:text-[var(--ledger-accent)]">
              Coffre
            </Link>
            <Link href="/portal" className="hover:text-[var(--ledger-accent)]">
              Portail
            </Link>
            <LedgerLockCoffreButton />
          </nav>
        </div>
      </header>
      ) : null}
      <main
        className={
          viewportLock
            ? "flex min-h-0 flex-1 flex-col overflow-hidden"
            : gateMode
              ? "flex flex-1 flex-col"
              : "flex-1"
        }
      >
        {children}
      </main>
    </OrderShellScan>
  );
}
