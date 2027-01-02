/** Listes à cocher des actes. Chaque renvoi vise le corpus RP `seven-wl-legacy`. */
export const LEGAL_ACT_CHECKLISTS: Record<string, Record<string, string>> = {
  requestedPieces: {
    rapport: "Rapport d'intervention ou d'arrestation (Proc. 123, 165-2)",
    motifs: "Motifs de l'arrestation et chefs d'infraction envisagés (Proc. 165-2)",
    notification: "Trace de la notification des droits (Proc. 120-3)",
    registre: "Registre de rétention (Proc. 136)",
    pv: "Procès-verbaux d'interrogatoire (Proc. 134)",
    temoignages: "Déclarations et témoignages recueillis (Proc. 165-2)",
    mandats: "Mandats délivrés et rapports d'exécution (Proc. 163, 165-2)",
    scelles: "Inventaire des saisies et des scellés (Proc. 147-3)",
    preuves: "Éléments que l'accusation entend utiliser au procès (Const. 42)",
    decharge: "Éléments favorables à la défense (Const. 42)",
  },
  proceduralGrounds: {
    notification: "Défaut ou insuffisance de notification des droits (Const. 35-36, Proc. 120)",
    avocat: "Atteinte au droit à l'assistance d'un avocat (Const. 38, Proc. 105 et 130)",
    duree: "Dépassement de la durée de rétention (Proc. 125-4)",
    scelles: "Défaut dans la conservation des preuves (Proc. 147-148)",
    preuve: "Preuve irrégulière (Proc. 204)",
    communication: "Défaut de communication d'éléments à la défense (Const. 42)",
  },
  mainRequests: {
    relaxe: "Prononcer la relaxe ou l'acquittement (Proc. 197)",
    nullite: "Prononcer la nullité des actes irréguliers (Proc. 209)",
    exclusion: "Écarter les preuves irrecevables (Proc. 191-2, 200)",
    requalification: "Requalifier les faits (Proc. 169)",
    restitution: "Ordonner la restitution des biens saisis (Proc. 197-4)",
    attenuation: "Retenir les circonstances atténuantes, à titre subsidiaire (Proc. 196-3)",
  },
};

export const CHARGE_POSITION_LABELS: Record<string, string> = {
  contestation: "Faits contestés",
  requalification: "Requalification demandée",
  reconnaissance: "Faits reconnus",
};

/** Libellés cochés, dans l'ordre de la liste. */
export function checkedLabels(field: string, value: unknown): string[] {
  const on = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  return Object.entries(LEGAL_ACT_CHECKLISTS[field] ?? {})
    .filter(([id]) => on[id] === true)
    .map(([, label]) => label);
}
