/** Secteurs pack cabinet (grille S·CORP). Aligné sur labelPackId cabinet dans grille.json. */
const CABINET_SECTOR_IDS = new Set(["justice_mairie"]);

const CABINET_EXECUTIVE_GRADE_IDS = new Set(["ceo", "named_partner"]);

/** Grades direction cabinet : finalisation réservée MANAGER+. */
export function gradeRequiresManagerFinalization(sectorId: string, gradeId: string): boolean {
  if (!CABINET_SECTOR_IDS.has(sectorId)) return false;
  return CABINET_EXECUTIVE_GRADE_IDS.has(gradeId);
}