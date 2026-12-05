import type { Metadata } from "next";
import Link from "next/link";
import { PublicContactForm } from "@/components/public/PublicContactForm";
import { PublicPageHeader } from "@/components/public/PublicPageHeader";
import { ScrollReveal } from "@/components/public/ScrollReveal";
import { brand } from "@/content/brand";
import { facadeContact, facadeLabels } from "@/content/facade";

export const metadata: Metadata = {
  title: "Contact",
  description: `Joindre le cabinet ${brand.legalName} à Los Santos : centrale S·CORP. et formulaire.`,
  openGraph: {
    title: `Contact · ${brand.shortName}`,
    description: `Centrale S·CORP. et formulaire. Accès à l'${facadeLabels.internalSpaceSecure}.`,
  },
};

export default function ContactPage() {
  return (
    <div className="pb-20">
      <PublicPageHeader
        kicker="Contact"
        title="Nous joindre"
        description={facadeContact.headerNote}
        hud
        breadcrumb="contact"
      />
      <p className="mx-auto mt-4 max-w-6xl px-4 text-sm italic text-[var(--scorp-muted)]">{facadeContact.recommendation}</p>
      <div className="mx-auto mt-12 grid max-w-6xl gap-8 px-4 md:grid-cols-2">
        <ScrollReveal>
          <div className="scorp-marble-surface h-full p-8">
            <h2 className="font-display text-xl text-white">{facadeContact.centralTitle}</h2>
            <p className="mt-4 text-[var(--scorp-muted)]">Los Santos, Comté de San Andreas</p>
            <p className="mt-6 text-sm leading-relaxed text-white">{facadeContact.centralNote}</p>
            <p className="mt-4 text-sm text-[var(--scorp-muted)]">{facadeContact.centralAlt}</p>
            <p className="mt-4 text-sm text-[var(--scorp-muted)]">{facadeContact.cabinetNote}</p>
          </div>
        </ScrollReveal>
        <ScrollReveal>
          <div className="scorp-marble-surface flex h-full flex-col p-8">
            <h2 className="font-display text-xl text-white">{facadeContact.formTitle}</h2>
            <PublicContactForm />
          </div>
        </ScrollReveal>
      </div>
      <div className="mx-auto mt-8 max-w-6xl px-4">
        <ScrollReveal>
          <div className="scorp-marble-surface p-8">
            <h2 className="font-display text-xl text-white">Correspondance confidentielle</h2>
            <p className="mt-4 text-sm leading-relaxed text-[var(--scorp-muted)]">{facadeContact.confidentialNote}</p>
            <Link href="/login" className="scorp-btn-primary mt-8 inline-flex w-fit">
              {facadeLabels.accessCta}
            </Link>
          </div>
        </ScrollReveal>
      </div>
    </div>
  );
}