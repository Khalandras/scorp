import Link from "next/link";
import { PortalTransitionLink } from "@/components/navigation/PortalTransitionLink";
import { facadePortalNav } from "@/content/facade";

type Block = { title: string; text: string; href: string; label: string };

export function PortalClientHomeBanner({
  blocks,
  employerPortalAccess = false,
}: {
  blocks: Block[];
  employerPortalAccess?: boolean;
}) {
  if (blocks.length === 0) return null;
  return (
    <section className="portal-card portal-card--holo mb-5 p-4">
      <p className="text-xs uppercase tracking-widest text-[var(--scorp-gold)]">
        {facadePortalNav.clientHomeBannerTitle}
      </p>
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        {blocks.map((b) => (
          <PortalTransitionLink key={b.href} href={b.href} className="rounded border border-[var(--scorp-border)] p-3">
            <p className="text-sm font-medium text-white">{b.title}</p>
            <p className="mt-1 text-xs text-[var(--scorp-muted)]">{b.text}</p>
            <span className="mt-2 inline-block text-xs text-[var(--scorp-gold)]">{b.label}</span>
          </PortalTransitionLink>
        ))}
      </div>
      <p className="mt-3 text-xs text-[var(--scorp-muted)]">
        {employerPortalAccess ? (
          <>
            Structure ou partenariat ?{" "}
            <Link href="/portal/tools/contracts" className="scorp-link">
              {facadePortalNav.structureHub}
            </Link>
          </>
        ) : (
          <>
            Besoin d&apos;un mandat ?{" "}
            <Link href="/contact" className="scorp-link">
              Contact cabinet
            </Link>
          </>
        )}
      </p>
    </section>
  );
}