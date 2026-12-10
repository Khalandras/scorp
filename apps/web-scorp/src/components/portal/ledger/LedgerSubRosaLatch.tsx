import Link from "next/link";

const latchClass =
  "font-mono text-[11px] text-zinc-600 transition-colors hover:text-amber-400/80";

export function LedgerSubRosaLatch({
  href = "/ledger/unlock",
  className = "",
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link href={href} className={`${latchClass} ${className}`.trim()} aria-label="Ouvrir session">
      ◈ SR · Verrouillé
    </Link>
  );
}