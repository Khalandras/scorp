import { loadSectorServicesDefaults } from "@/lib/contracts/b2b/b2b-agreement-registry";

export type SectorOfferingPreset = {
  grilleLineId: string;
  label: string;
  defaultUnitPrice?: number;
};

export function sectorOfferingsForId(sectorId: string): SectorOfferingPreset[] {
  const all = loadSectorServicesDefaults() as Record<
    string,
    { grilleLineId: string; label: string; defaultUnitPrice?: number }[]
  >;
  return all[sectorId] ?? [];
}