import type { Metadata } from "next";
import Link from "next/link";
import { HudMetaLine } from "@/components/public/HudMetaLine";
import { PublicPageHeader } from "@/components/public/PublicPageHeader";
import { brand } from "@/content/brand";
import { facadeMentions } from "@/content/facade";

export const metadata: Metadata = {
  title: "Mentions légales",
  description: `Cadre réglementaire du cabinet ${brand.legalName} à Los Santos et renvoi vers les mentions légales de l'éditeur du site.`,
  robots: { index: true, follow: true },
};

const sommaire = [
  ...facadeMentions.sections.map((s) => ({ id: s.id, title: s.title })),
  { id: facadeMentions.realLegal.id, title: facadeMentions.realLegal.title },
];

export default function MentionsPage() {
  const { realLegal } = facadeMentions;

  return (
    <div className="pb-20">
      <PublicPageHeader
        kicker="Informations"
        title="Mentions légales"
        description={facadeMentions.pageDescription}
        hud
        breadcrumb="mentions"
      />
      <div className="mx-auto mt-8 max-w-6xl px-4">
        <p className="scorp-hud-meta max-w-3xl">{facadeMentions.intro}</p>
      </div>
      <div className="mx-auto mt-12 grid max-w-6xl gap-10 px-4 md:grid-cols-[12rem_1fr]">
        <nav className="text-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--scorp-gold)]">Sommaire</p>
          <ul className="mt-4 space-y-2 text-[var(--scorp-muted)]">
            {sommaire.map((s) => (
              <li key={s.id}>
                <Link href={`#${s.id}`} className="scorp-focus-ring hover:text-[var(--scorp-gold)]">
                  {s.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-10 border-t border-[var(--scorp-border)] pt-10 md:border-t-0 md:pt-0">
          {facadeMentions.sections.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-28">
              <div className="scorp-hud-title-wrap">
                <h2 className="font-display scorp-hud-bracket text-xl text-white">{s.title}</h2>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[var(--scorp-muted)]">{s.body}</p>
            </section>
          ))}
          <section
            id={realLegal.id}
            className="scorp-hud-panel scorp-hud-chamfer scroll-mt-28 border-[color-mix(in_srgb,var(--scorp-gold)_22%,transparent)] bg-[var(--scorp-bg-elevated)] p-8"
          >
            <HudMetaLine sector="SECTEUR · ÉDITEUR" className="mb-4" />
            <h2 className="font-display text-xl text-white">{realLegal.title}</h2>
            <p className="mt-4 text-sm leading-relaxed text-[var(--scorp-muted)]">{realLegal.body}</p>
            <p className="mt-3 text-xs text-[var(--scorp-muted)]">{realLegal.note}</p>
            <a
              href={realLegal.href}
              className="scorp-btn-primary scorp-focus-ring mt-6 inline-flex"
              rel="noopener noreferrer"
            >
              {realLegal.linkLabel}
            </a>
          </section>
        </div>
      </div>
    </div>
  );
}
