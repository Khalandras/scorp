export type HonorairesPageProfile = "all" | "part" | "ent" | "penal" | "commis";

export type HonorairesSectionId = "A" | "B" | "C" | "D" | "E" | "F";

const VISIBLE: Record<HonorairesPageProfile, HonorairesSectionId[]> = {
  all: ["A", "B", "C", "D", "E", "F"],
  part: ["A", "B", "D", "F"],
  ent: ["A", "C", "F"],
  penal: ["A", "D", "E", "F"],
  commis: ["D", "F"],
};

export function honorairesSectionVisible(section: HonorairesSectionId, profile: HonorairesPageProfile): boolean {
  return VISIBLE[profile].includes(section);
}

export const HONORAIRES_PAGE_PROFILES: { id: HonorairesPageProfile; label: string }[] = [
  { id: "all", label: "Tout" },
  { id: "part", label: "Particuliers" },
  { id: "ent", label: "Entreprises" },
  { id: "penal", label: "Urgence pénale" },
  { id: "commis", label: "Commis d'office" },
];