"use client";

import { SectionIndexRail } from "@/components/public/SectionIndexRail";
import { vitrineHonorairesSections } from "@/lib/vitrine-honoraires-sections";

export function HonorairesSectionRail() {
  return <SectionIndexRail sections={vitrineHonorairesSections as unknown as { id: string; label: string }[]} />;
}