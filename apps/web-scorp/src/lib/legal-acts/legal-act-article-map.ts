/**
 * Chaque renvoi nomme son texte : un même numéro existe dans la Constitution, la procédure et le code pénal.
 * `const:` Constitution, `proc:` procédure criminelle, `penal:` code pénal, `civil:` dispositions du cabinet.
 * `proc:149:1,4` ne reprend que les alinéas 149-1 et 149-4.
 */
/** Références canoniques par module cochable. */
export const MODULE_ARTICLE_REFS: Record<string, string[]> = {
  const_30: ["const:30"],
  const_35_36: ["const:35", "const:36"],
  const_38: ["const:38"],
  const_41: ["const:41"],
  const_42: ["const:41", "const:42"],
  const_62: ["const:62"],
  proc_191: ["proc:191:2,3"],
  penal_324: ["penal:324"],
};

/** Références additionnelles par type d'acte (hors modules). */
export const ACT_BASE_REFS: Record<string, string[]> = {
  chronologie_factuelle: [],
  declaration_client: ["const:35", "const:36", "const:38"],
  pg_prise_en_charge_communication: ["const:41", "const:42", "proc:105:2", "proc:165:2"],
  plainte_reclamation_331: ["const:331", "const:330", "const:62"],
  urgence_defense: ["const:38", "proc:105:2", "proc:130:3,4", "proc:131:1", "proc:133:1"],
  habeas_retention: ["proc:125:2,4", "proc:218:3", "proc:219:2,3,4"],
  mise_en_demeure_42: ["const:42", "proc:105:2", "proc:165:2", "proc:191:2"],
  pg_orientation: ["proc:167:2", "proc:173:2", "proc:169:3", "proc:170:4", "proc:175:2"],
  juge_incident: ["proc:191:2,3"],
  biens_mesures: ["proc:149:1,2,4", "proc:159:5", "proc:220:3"],
  memoire_defense: ["proc:185:3", "proc:191:2", "proc:200:1,5"],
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