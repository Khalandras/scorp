import Link from "next/link";
import { CharterPromoBand } from "@/components/public/CharterPromoBand";
import { facadeCabinet } from "@/content/facade";
import { JsonLdLegalService } from "@/components/public/JsonLdLegalService";
import { ContactStrip } from "@/components/public/ContactStrip";
import { DomainGrid } from "@/components/public/DomainGrid";
import { HeroSection } from "@/components/public/HeroSection";
import { HudScrollReveal } from "@/components/public/HudScrollReveal";
import { ScrollReveal } from "@/components/public/ScrollReveal";
import { SectionIndexRail } from "@/components/public/SectionIndexRail";
import { SectionShell } from "@/components/public/SectionShell";
import { StatsStripAnimated } from "@/components/public/StatsStripAnimated";
import { TeamSection } from "@/components/public/TeamSection";
import { VitrineMobileSectionDock } from "@/components/public/VitrineMobileSectionDock";

export default function HomePage() {
  return (
    <>
      <JsonLdLegalService />
      <SectionIndexRail />
      <HeroSection />
      <div className="mx-auto max-w-6xl px-4">
        <HudScrollReveal scan staggerIndex={0}>
          <StatsStripAnimated />
        </HudScrollReveal>
      </div>
      <CharterPromoBand />
      <SectionShell
        id="competences"
        kicker="Compétences"
        title="Domaines d'intervention"
        index="01"
        hud
        scanOnEnter
        staggerIndex={0}
      >
        <DomainGrid />
        <Link href="/expertises" className="scorp-link scorp-link-cta scorp-focus-ring mt-6 inline-block text-sm">
          Voir le détail des expertises
        </Link>
      </SectionShell>
      <SectionShell id="presentation" kicker="Présentation" title="Un cabinet exigeant" index="02" hud>
        <ScrollReveal staggerIndex={1}>
          <div className="max-w-3xl space-y-4 text-lg leading-relaxed text-[var(--scorp-muted)]">
            {facadeCabinet.intro.map((p) => (
              <p key={p.slice(0, 32)}>{p}</p>
            ))}
          </div>
        </ScrollReveal>
      </SectionShell>
      <SectionShell
        id="equipe"
        kicker="Collaborateurs"
        title="L'équipe"
        index="03"
        hud
        scanOnEnter
        staggerIndex={2}
      >
        <TeamSection />
      </SectionShell>
      <SectionShell
        id="contact"
        kicker="Contact"
        title="Nous joindre"
        index="04"
        hud
        scanOnEnter
        staggerIndex={3}
        className="pb-24 xl:pb-12"
      >
        <ContactStrip />
      </SectionShell>
      <VitrineMobileSectionDock />
    </>
  );
}
