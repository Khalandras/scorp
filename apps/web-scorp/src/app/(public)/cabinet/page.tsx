import type { Metadata } from "next";
import { VitrineReadingComfortToggle } from "@/components/public/VitrineReadingComfortToggle";
import { VitrineSectionReveal } from "@/components/motion/VitrineMotionPrimitives";
import { PublicPageHeader } from "@/components/public/PublicPageHeader";
import { ScrollReveal } from "@/components/public/ScrollReveal";
import { ScorpCharterConstellation } from "@/components/public/charter";
import { SectionShell } from "@/components/public/SectionShell";
import { brand } from "@/content/brand";
import { facadeCabinet } from "@/content/facade";

export const metadata: Metadata = {
  title: "Le cabinet",
  description: `${brand.legalName} à Los Santos. Zachary Sinclair, CEO. Lazarus Sinclair, associé named partner.`,
  openGraph: {
    title: `Le cabinet · ${brand.shortName}`,
    description: "Valeurs, méthode et direction. Cabinet privé à Los Santos.",
  },
};

export default function CabinetPage() {
  return (
    <div className="pb-7 md:pb-8">
      <PublicPageHeader
        kicker={brand.legalName}
        title="Le cabinet"
        description="Zachary et Lazarus Sinclair. Discrétion, rigueur et défense active."
        hud
        breadcrumb="cabinet"
      />
      <div className="mx-auto mt-4 flex max-w-6xl justify-end px-4">
        <VitrineReadingComfortToggle />
      </div>
      <div className="mx-auto mt-4 max-w-6xl space-y-5 px-4">
        <ScrollReveal>
        <VitrineSectionReveal className="max-w-3xl space-y-4 text-[var(--scorp-muted)] leading-relaxed">
          {facadeCabinet.intro.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
          <ol className="mt-6 space-y-4 border-l border-[var(--scorp-border)] pl-6">
            {facadeCabinet.milestones.map((m) => (
              <li key={m.year}>
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--scorp-gold)]">{m.year}</p>
                <p className="mt-2 text-sm">{m.text}</p>
              </li>
            ))}
          </ol>
        </VitrineSectionReveal>
        </ScrollReveal>
        <ScrollReveal>
          <div className="scorp-hero-perspective overflow-hidden rounded-[var(--scorp-radius)] border border-[var(--scorp-border)] bg-[var(--scorp-bg-elevated)] p-4 md:p-6">
            <ScorpCharterConstellation variant="cabinet" />
          </div>
        </ScrollReveal>
      </div>
      <SectionShell id="deontologie" kicker="Déontologie" title="Confidentialité" className="pb-8" contentVisibility>
        <p className="max-w-3xl text-[var(--scorp-muted)]">{facadeCabinet.confidentiality}</p>
      </SectionShell>
    </div>
  );
}
