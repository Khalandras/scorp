import Link from "next/link";

export function PocketTerminalCard({
  matterHref,
  matterLabel,
}: {
  matterHref?: string;
  matterLabel?: string;
}) {
  return (
    <section className="portal-card portal-corner-frame mt-5 p-4 md:hidden">
      <p className="font-portal-mono text-[10px] uppercase tracking-widest text-[var(--scorp-gold)]">
        Pocket Terminal
      </p>
      <p className="mt-2 text-sm text-[var(--scorp-muted)]">
        Accès rapide à votre dossier et aux messages cabinet.
      </p>
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        {matterHref ? (
          <Link href={matterHref} className="rounded border border-[var(--portal-border)] px-3 py-1 text-[var(--scorp-gold)]">
            {matterLabel ?? "Dossier"}
          </Link>
        ) : null}
        <Link href="/portal/inbox" className="rounded border border-[var(--portal-border)] px-3 py-1 text-white">
          Messages
        </Link>
        <Link href="/portal/compte" className="rounded border border-[var(--portal-border)] px-3 py-1 text-white">
          Compte
        </Link>
      </div>
    </section>
  );
}