/** Références canoniques par module cochable (Constitution / Proc. Seven WL Thomas). */
export const MODULE_ARTICLE_REFS: Record<string, string[]> = {
  const_30: ["Article 30"],
  const_35_36: ["Article 35", "Article 36"],
  const_38: ["Article 38"],
  const_41: ["Article 41"],
  const_42: ["Article 41", "Article 42"],
  const_62: ["Article 62"],
  proc_191: ["Article 191"],
  penal_324: ["Article 324"],
};

/** Références additionnelles par type d'acte (hors modules). */
export const ACT_BASE_REFS: Record<string, string[]> = {
  chronologie_factuelle: [],
  declaration_client: ["Article 35", "Article 36", "Article 38"],
  pg_prise_en_charge_communication: ["Article 41", "Article 42", "Article 105", "Article 165"],
  plainte_reclamation_331: ["Article 331", "Article 330", "Article 62"],
  urgence_defense: ["Article 38", "Article 105", "Article 130", "Article 131", "Article 133"],
  habeas_retention: ["Article 125", "Article 218", "Article 219"],
  mise_en_demeure_42: ["Article 42", "Article 61", "Article 62"],
  pg_orientation: ["Article 167", "Article 173", "Article 169", "Article 170", "Article 175"],
  juge_incident: ["Article 191"],
  biens_mesures: ["Article 149", "Article 1357", "Article 156", "Article 179"],
  memoire_defense: ["Article 185", "Article 187", "Article 188", "Article 194"],
  attestation_temoin: [],
  mise_en_demeure_civile: ["civil:obligations", "civil:mise-en-demeure", "civil:saisie"],
  ecrit_libre: [],
};

export function collectArticleRefsForAct(
  actKey: string,
  activeModules: Record<string, boolean>,
): string[] {
  const set = new Set<string>(ACT_BASE_REFS[actKey] ?? []);
  for (const [mod, on] of Object.entries(activeModules)) {
    if (!on) continue;
    for (const ref of MODULE_ARTICLE_REFS[mod] ?? []) {
      set.add(ref);
    }
  }
  return [...set];
}