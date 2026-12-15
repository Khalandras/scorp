import type { Metadata } from "next";
import Link from "next/link";
import { PublicContactForm } from "@/components/public/PublicContactForm";
import { VitrineReadingComfortToggle } from "@/components/public/VitrineReadingComfortToggle";
import { VitrineSectionReveal } from "@/components/motion/VitrineMotionPrimitives";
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
      <div className="mx-auto mt-4 flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4">
        <p className="text-sm italic text-[var(--scorp-muted)]">{facadeContact.recommendation}</p>
        <VitrineReadingComfortToggle />
      </div>
      <div className="mx-auto mt-6 grid max-w-6xl gap-6 px-4 md:grid-cols-2 md:items-start">
        <ScrollReveal>
          <VitrineSectionReveal>
            <div className="scorp-marble-surface h-full p-5">
              <h2 className="font-display text-xl text-white">{facadeContact.centralTitle}</h2>
              <p className="mt-4 text-[var(--scorp-muted)]">Los Santos, Comté de San Andreas</p>
              <p className="mt-6 text-sm leading-relaxed text-white">{facadeContact.centralNote}</p>
              <p className="mt-4 text-sm text-[var(--scorp-muted)]">{facadeContact.centralAlt}</p>
              <p className="mt-4 text-sm text-[var(--scorp-muted)]">{facadeContact.cabinetNote}</p>
            </div>
          </VitrineSectionReveal>
        </ScrollReveal>
        <ScrollReveal>
          <VitrineSectionReveal>
            <div className="scorp-marble-surface flex h-full flex-col p-5">
              <h2 className="font-display text-xl text-white">{facadeContact.formTitle}</h2>
              <PublicContactForm />
            </div>
          </VitrineSectionReveal>
        </ScrollReveal>
      </div>
      <div className="mx-auto mt-5 max-w-6xl px-4">
        <ScrollReveal>
          <VitrineSectionReveal>
          <div className="scorp-marble-surface p-5">
            <h2 className="font-display text-xl text-white">Correspondance confidentielle</h2>
            <p className="mt-4 text-sm leading-relaxed text-[var(--scorp-muted)]">{facadeContact.confidentialNote}</p>
            <Link href="/login" className="scorp-btn-primary mt-4 inline-flex w-fit">
              {facadeLabels.accessCta}
            </Link>
          </div>
          </VitrineSectionReveal>
        </ScrollReveal>
      </div>
    </div>
  );
}