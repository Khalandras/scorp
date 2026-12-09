"use client";

import { SectionIndexRail } from "@/components/public/SectionIndexRail";
import {
  honorairesSectionVisible,
  type HonorairesPageProfile,
  type HonorairesSectionId,
} from "@/lib/honoraires/honoraires-profile-filter";
import { vitrineHonorairesSections } from "@/lib/vitrine-honoraires-sections";

const SECTION_LETTER: Record<string, HonorairesSectionId> = {
  conseil: "A",
  particuliers: "B",
  entreprises: "C",
  judiciaire: "D",
  "mission-ponctuelle": "E",
  options: "F",
};

export function HonorairesSectionRail({ profile = "all" }: { profile?: HonorairesPageProfile }) {
  const sections = vitrineHonorairesSections.filter((s) => {
    const letter = SECTION_LETTER[s.id];
    return letter ? honorairesSectionVisible(letter, profile) : true;
  });
  return <SectionIndexRail sections={sections as unknown as { id: string; label: string }[]} />;
}