import Link from "next/link";
import { facadeHero, facadeLabels } from "@/content/facade";
import { HeroVisual } from "@/components/public/HeroVisual";
import { HeroReadoutPanel } from "@/components/public/HeroReadoutPanel";

export function HeroSection() {
  return (
    <section
      id="scorp-hero"
      className="scorp-hero-perspective scorp-scan-once-hero relative overflow-hidden border-b border-[var(--scorp-border)] scorp-rule-double py-10 md:py-14"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 lg:grid-cols-2 lg:gap-8">
        <div>
          <p className="flex items-center gap-3 text-xs font-medium uppercase tracking-[0.3em] text-[var(--scorp-gold)]">
            <span className="h-px w-8 bg-[var(--scorp-gold)] opacity-50" />
            {facadeHero.kicker}
          </p>
          <h1 className="font-display mt-6 text-[clamp(2.25rem,6vw,3.75rem)] font-medium leading-[1.1] text-white">
            {facadeHero.name}
          </h1>
          <p className="mt-3 text-lg italic text-[var(--scorp-gold-dim)] md:text-xl">{facadeHero.subtitle}</p>
          <p className="mt-8 max-w-xl text-base leading-relaxed text-[var(--scorp-muted)] md:text-lg">{facadeHero.lead}</p>
          <p className="mt-4 text-sm italic text-[var(--scorp-muted)]">{facadeHero.subRosa}</p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link href="/login" className="scorp-btn-primary">
              {facadeLabels.accessCta}
            </Link>
            <Link href="/expertises" className="scorp-btn-ghost">
              Nos expertises
            </Link>
          </div>
        </div>
        <HeroVisual />
      </div>
      <HeroReadoutPanel className="scorp-hero-readout-dock mx-auto mt-8 max-w-[14rem] px-4 md:hidden" />
      <blockquote className="scorp-quote-stele scorp-quote-stele-readout mx-auto mt-10 max-w-6xl px-6 text-lg italic leading-relaxed text-[var(--scorp-muted)] md:px-4 md:pl-8 md:text-xl">
        « {facadeHero.quote} »
        <footer className="mt-4 font-sans text-sm not-italic text-[var(--scorp-gold)]">{facadeHero.quoteAuthor}</footer>
      </blockquote>
    </section>
  );
}