import Link from "next/link";
import type { ReactNode } from "react";

export function VisitorStamp({
  children,
  href,
  linkLabel,
}: {
  children: ReactNode;
  href: string;
  linkLabel: string;
}) {
  return (
    <div aria-live="polite" className="mt-6 inline-block w-full max-w-2xl">
      <div className="portal-visitor-stamp rounded-sm p-[3px] transition-shadow duration-[var(--motion-base)] hover:shadow-[var(--portal-cyber-glow)]">
        <div className="border border-[color-mix(in_srgb,var(--portal-cyber-accent-hot)_40%,transparent)] bg-[color-mix(in_srgb,var(--portal-surface)_92%,black)] px-5 py-4">
          <p className="portal-signal-label text-[var(--portal-cyber-accent-hot)]">Visiteur</p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--scorp-muted)]">
            {children}{" "}
            <Link href={href} className="scorp-link">
              {linkLabel}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
