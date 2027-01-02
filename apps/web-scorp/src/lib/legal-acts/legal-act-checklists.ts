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
  detentionGrounds: {
    base: "Absence de base légale ou de cause probable (Proc. 125-2, 218-3)",
    duree: "Dépassement de la durée de 24 heures, sans prolongation régulière (Proc. 125-4, 126-1)",
    prolongation: "Prolongation non motivée ou non consignée (Proc. 126-4)",
    presentation: "Absence de présentation à l'autorité compétente dans les délais (Proc. 127-1)",
    droits: "Absence de notification des droits (Proc. 120, 218-3)",
    avocat: "Atteinte au droit à l'assistance d'un avocat (Proc. 130)",
    soins: "Consultation médicale non accordée (Proc. 131-1)",
    mandat: "Irrégularité d'un mandat (Proc. 218-3)",
  },
  detentionRequests: {
    liberation: "Ordonner la libération immédiate (Proc. 219-3, 219-4)",
    dossier: "Ordonner la production immédiate du dossier (Proc. 219-3)",
    audition: "Entendre la personne détenue (Proc. 219-3)",
    justification: "Exiger la justification de la mesure (Proc. 219-3)",
    limitation: "Limiter la détention, à titre subsidiaire (Proc. 219-3)",
    exclusion: "Écarter les actes réalisés hors délai (Proc. 127-4)",
  },
  restitutionGrounds: {
    inutile: "Conservation devenue inutile à la procédure (Proc. 149-1)",
    droit: "Propriété ou détention légitime du demandeur (Proc. 149-2)",
    refus: "Aucun motif de refus de restitution établi (Proc. 149-3)",
    mandat: "Mandat de saisie irrégulier ou dépassé (Proc. 159-3)",
    inventaire: "Inventaire absent ou incomplet (Proc. 147-3)",
    tracabilite: "Défaut de traçabilité des biens (Proc. 148-2)",
    vehicule: "Immobilisation du véhicule sans motif légal (Proc. 141-4)",
  },
  assetRequests: {
    restitution: "Ordonner la restitution des biens (Proc. 149-4)",
    controle: "Contrôler la légalité de la saisie (Proc. 159-5)",
    limitation: "Limiter la saisie, à titre subsidiaire (Proc. 159-5)",
    inventaire: "Ordonner la communication de l'inventaire des scellés (Proc. 147-3)",
    mesures: "Lever ou modifier les mesures contestées (Proc. 220-4)",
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
