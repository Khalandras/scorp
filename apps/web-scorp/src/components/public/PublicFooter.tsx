import Link from "next/link";
import { LsWireframeBand } from "@/components/public/LsWireframeBand";
import { brand } from "@/content/brand";
import { facadeHudSystem, facadeLabels } from "@/content/facade";

export function PublicFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-[var(--scorp-border)] scorp-rule-double bg-[var(--scorp-bg-elevated)]">
      <LsWireframeBand />
      <p className="scorp-hud-meta mx-auto max-w-6xl px-4 pt-4 pb-6">
        {facadeHudSystem.siteRef} · {year} · {facadeHudSystem.sectorPublic}
      </p>
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 md:py-7 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="font-display text-lg text-white">{brand.shortName}</p>
          <p className="mt-2 max-w-xs text-sm text-[var(--scorp-muted)]">
            {brand.legalName} à Los Santos. Legal, Inquiry, Strategy.
          </p>
        </div>
        <nav className="flex flex-col gap-2 text-sm text-[var(--scorp-muted)]">
          <Link href="/expertises" className="hover:text-[var(--scorp-gold)]">
            Expertises
          </Link>
          <Link href="/cabinet" className="hover:text-[var(--scorp-gold)]">
            Le cabinet
          </Link>
          <Link href="/honoraires" className="hover:text-[var(--scorp-gold)]">
            Honoraires
          </Link>
          <Link href="/droit" className="hover:text-[var(--scorp-gold)]">
            Recherche juridique
          </Link>
          <Link href="/contact" className="hover:text-[var(--scorp-gold)]">
            Contact
          </Link>
          <Link href="/mentions" className="hover:text-[var(--scorp-gold)]">
            Mentions légales
          </Link>
          <Link href="/login" className="hover:text-[var(--scorp-gold)]">
            {facadeLabels.internalSpace}
          </Link>
        </nav>
        <p className="text-xs text-[var(--scorp-muted)] md:text-right">
          Comté de Los Santos · San Andreas
          <span className="mt-1 block">© {year} {brand.legalName}</span>
        </p>
      </div>
    </footer>
  );
}
