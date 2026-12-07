"use client";

import { HeroParticleField } from "@/components/public/HeroParticleField";
import { HeroReadoutPanel } from "@/components/public/HeroReadoutPanel";
import { ScorpLogo } from "@/components/public/ScorpLogo";
import { HeroSealLayer } from "@/components/public/three/HeroSealLayer";
import { LsWireframeSilhouette } from "@/components/public/LsWireframeSilhouette";

export function HeroVisualClient() {
  return (
    <div
      aria-hidden
      className="relative mt-4 flex min-h-[240px] items-center justify-center lg:mt-0 lg:justify-end"
    >
      <LsWireframeSilhouette className="pointer-events-none absolute bottom-0 left-0 right-0 z-0 h-24 w-full opacity-[0.05]" />
      <HeroParticleField />
      <div className="pointer-events-none absolute inset-0 z-0 opacity-40">
        <HeroSealLayer />
      </div>
      <div className="relative z-[1] flex items-center justify-center lg:justify-end">
        <ScorpLogo
          variant="hero"
          animate
          leadingSlot={
            <HeroReadoutPanel className="scorp-hero-readout-dock scorp-hero-readout-beside-logo hidden max-w-[11rem] shrink-0 md:block" />
          }
        />
      </div>
    </div>
  );
}