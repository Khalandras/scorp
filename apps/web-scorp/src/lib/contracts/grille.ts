import { loadGrille, type GrilleGrade, type GrilleSector } from "@/lib/contracts/content-loader";

export function lookupSector(sectorId: string): GrilleSector | null {
  const grille = loadGrille();
  return grille.sectors.find((s) => s.id === sectorId) ?? null;
}

export function lookupSectorGrade(
  sectorId: string,
  gradeId: string,
): (GrilleGrade & { sector: GrilleSector }) | null {
  const sector = lookupSector(sectorId);
  if (!sector) return null;
  const grade = sector.grades.find((g) => g.gradeId === gradeId);
  if (!grade) return null;
  return { ...grade, sector };
}

export function listSectors() {
  return loadGrille().sectors;
}

export function grilleMeta() {
  const g = loadGrille();
  return { version: g.version, effectiveDate: g.effectiveDate, paymentFrequency: g.paymentFrequency };
}