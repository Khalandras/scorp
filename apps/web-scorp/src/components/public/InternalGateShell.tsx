import Link from "next/link";

export function InternalGateShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#050506] text-[var(--scorp-text)]">
      <main className="flex flex-1 flex-col">{children}</main>
      <footer className="border-t border-[var(--scorp-border)] px-4 py-6 text-center text-xs text-[var(--scorp-muted)]">
        <Link href="/mentions" className="scorp-link">
          Mentions légales
        </Link>
        {" · "}
        <Link href="/" className="scorp-link">
          Site public S·CORP.
        </Link>
      </footer>
    </div>
  );
}