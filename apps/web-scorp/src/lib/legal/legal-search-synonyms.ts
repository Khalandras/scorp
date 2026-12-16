/** Expansion métier (langage courant → termes du corpus). */
export const LEGAL_SEARCH_SYNONYM_GROUPS: string[][] = [
  ["braquage", "vol", "arme", "extorsion", "vol avec arme"],
  ["meurtre", "assassinat", "homicide"],
  ["stupefiants", "stup", "drogue", "weed", "coke", "cannabis", "narcotique"],
  ["fuite", "refus", "obtempérer", "délit de fuite"],
  ["garde", "vue", "gav", "rétention", "audition", "avocat", "custody"],
  ["procureur", "bureau", "parquet"],
  ["perquisition", "fouille"],
  ["mandat", "réquisition"],
  ["droits", "accusé", "suspect", "notification"],
  ["vice", "procédure", "nullité"],
];

export function expandWithSynonymGroups(words: string[]): string[] {
  const out = new Set(words);
  for (const w of words) {
    for (const group of LEGAL_SEARCH_SYNONYM_GROUPS) {
      const hit = group.some((g) => w.includes(g) || g.includes(w));
      if (hit) group.forEach((g) => out.add(g));
    }
  }
  return [...out];
}