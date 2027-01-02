/**
 * Chaque renvoi nomme son texte : un même numéro existe dans la Constitution, la procédure et le code pénal.
 * `const:` Constitution, `proc:` procédure criminelle, `penal:` code pénal, `civil:` dispositions du cabinet.
 */
/** Références canoniques par module cochable. */
export const MODULE_ARTICLE_REFS: Record<string, string[]> = {
  const_30: ["const:30"],
  const_35_36: ["const:35", "const:36"],
  const_38: ["const:38"],
  const_41: ["const:41"],
  const_42: ["const:41", "const:42"],
  const_62: ["const:62"],
  proc_191: ["proc:191"],
  penal_324: ["penal:324"],
};

/** Références additionnelles par type d'acte (hors modules). */
export const ACT_BASE_REFS: Record<string, string[]> = {
  chronologie_factuelle: [],
  declaration_client: ["const:35", "const:36", "const:38"],
  pg_prise_en_charge_communication: ["const:41", "const:42", "proc:105", "proc:165"],
  plainte_reclamation_331: ["const:331", "const:330", "const:62"],
  urgence_defense: ["const:38", "proc:105", "proc:130", "proc:131", "proc:133"],
  habeas_retention: ["proc:125", "proc:218", "proc:219"],
  mise_en_demeure_42: ["const:42", "const:61", "proc:105", "proc:165"],
  pg_orientation: ["proc:167", "proc:173", "proc:169", "proc:170", "proc:175"],
  juge_incident: ["proc:191"],
  biens_mesures: ["proc:149", "proc:227", "proc:179"],
  memoire_defense: ["proc:185", "proc:191", "proc:200"],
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