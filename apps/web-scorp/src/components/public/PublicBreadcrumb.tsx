import Link from "next/link";
import { type FacadeHudBreadcrumbKey, facadeHudBreadcrumb } from "@/content/facade";

type PublicBreadcrumbProps = {
  current: FacadeHudBreadcrumbKey;
  className?: string;
};

export function PublicBreadcrumb({ current, className = "" }: PublicBreadcrumbProps) {
  const pageLabel = facadeHudBreadcrumb[current];
  return (
    <nav className={`scorp-hud-meta ${className}`} aria-label="Fil d'Ariane">
      <Link href="/" className="scorp-link text-[var(--scorp-signal-cold)] hover:text-[var(--scorp-gold)]">
        LOC · VITRINE
      </Link>
      <span aria-hidden> / </span>
      <span className="text-[var(--scorp-gold-dim)]">{pageLabel.toUpperCase()}</span>
    </nav>
  );
}
