import type { Metadata } from "next";
import Link from "next/link";
import { RedactedText } from "@/components/public/RedactedText";
import { DomainGrid } from "@/components/public/DomainGrid";
import { facadeExpertisesRedactedClause } from "@/content/facade";
import { VitrineReadingComfortToggle } from "@/components/public/VitrineReadingComfortToggle";
import { VitrineSectionReveal } from "@/components/motion/VitrineMotionPrimitives";
import { PublicPageHeader } from "@/components/public/PublicPageHeader";
import { ScrollReveal } from "@/components/public/ScrollReveal";
import { SectionShell } from "@/components/public/SectionShell";
import { brand } from "@/content/brand";

export const metadata: Metadata = {
  title: "Expertises",
  description: `Pôles d'intervention du cabinet ${brand.legalName} à Los Santos.`,
  openGraph: {
    title: `Expertises · ${brand.shortName}`,
    description: "Pénal, affaires et conseil préventif à Los Santos.",
  },
};

const details = [
  {
    id: "penal",
    title: "Droit pénal",
    body: "Assistance dès la garde à vue, préparation de l'instruction, plaidoirie et exécution. Le cabinet porte une attention particulière aux nullités de procédure et à la qualification des faits.",
  },
  {
    id: "affaires",
    title: "Droit des affaires",
    body: "Contentieux commercial, conformité réglementaire, structure des opérations sensibles. Accompagnement des dirigeants face aux autorités.",
  },
  {
    id: "conseil",
    title: "Conseil préventif",
    body: "Analyse de risque avant litige, relecture de conventions, préparation aux auditions dans un cadre non contentieux.",
  },
];

export default function ExpertisesPage() {
  return (
    <div className="pb-16">
      <PublicPageHeader
        kicker="Expertises"
        title="Nos pôles d'intervention"
        description="Trois lignes complémentaires, une même exigence de confidentialité et de méthode."
        hud
        breadcrumb="expertises"
      />
      <div className="mx-auto flex max-w-6xl justify-end px-4 pt-2">
        <VitrineReadingComfortToggle />
      </div>
      <SectionShell kicker="Vue d'ensemble" title="Répartition des compétences" contentVisibility>
        <DomainGrid />
      </SectionShell>
      <div className="mx-auto max-w-6xl px-4 pb-8">
        <nav className="mb-10 flex flex-wrap gap-4 text-sm text-[var(--scorp-muted)]">
          {details.map((d) => (
            <Link key={d.id} href={`#${d.id}`} className="scorp-link">
              {d.title}
            </Link>
          ))}
        </nav>
        <div className="scorp-section-cv space-y-12">
          {details.map((d, i) => (
            <ScrollReveal key={d.id}>
              <VitrineSectionReveal>
              <article
                id={d.id}
                className="scroll-mt-28 grid gap-4 border-t border-[var(--scorp-border)] pt-10 md:grid-cols-[4rem_1fr]"
              >
                <p className="font-display text-2xl text-[var(--scorp-gold)]">{String(i + 1).padStart(2, "0")}</p>
                <div>
                  <h2 className="font-display text-2xl text-white">{d.title}</h2>
                  <p className="mt-4 leading-relaxed text-[var(--scorp-muted)]">
                    {d.body}
                    {d.id === "penal" ? (
                      <>
                        {" "}
                        <RedactedText code="INQUIRY-URGENCE">{facadeExpertisesRedactedClause}</RedactedText>
                      </>
                    ) : null}
                  </p>
                </div>
              </article>
              </VitrineSectionReveal>
            </ScrollReveal>
          ))}
          <Link href="/contact" className="scorp-btn-primary scorp-link-cta inline-flex">
            Prendre contact
          </Link>
        </div>
      </div>
    </div>
  );
}
