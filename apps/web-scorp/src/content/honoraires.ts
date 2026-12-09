/** Grille indicative cabinet, convention avant mission. */

export const honorairesRedactedClause =
  "Grille interne réservée aux mandats critique / protecteur de source : palier négocié hors publication et verrouillé sous NDA cabinet.";

export const honorairesDureeInitialeSemaines = 4;

export const honorairesDisclaimers = [
  "Montants indicatifs à Los Santos. Convention d'honoraires écrite avant toute mission ; confirmation au premier contact selon les chefs retenus.",
  "Forfaits hebdomadaires : une facture par semaine, durée initiale de quatre semaines renouvelable par écrit. Les actes judiciaires hors périmètre du forfait s'ajoutent lorsque l'acte a lieu.",
  "Plea et procès ne se cumulent pas sur le même dossier pour la même phase. Le barème commis d'office est une référence publique distincte des honoraires privés.",
] as const;

export const honorairesForfaitsParticulier = [
  {
    id: "acces",
    packId: "pack_part_acces",
    label: "Accès dossier",
    detail: "Conseil, suivi dossier et relecture simple. Sans comparution incluse.",
    amountPerWeek: 3500,
  },
  {
    id: "defense",
    packId: "pack_part_defense",
    label: "Défense",
    detail: "Coordination DOJ et une comparution ou déplacement par semaine.",
    amountPerWeek: 9000,
  },
  {
    id: "integral",
    packId: "pack_part_integral",
    label: "Intégral",
    detail: "Stratégie complète, priorité associé, volume tribunal raisonnable.",
    amountPerWeek: 20000,
  },
] as const;

export const honorairesForfaitsEntreprise = [
  {
    id: "portail",
    packId: "pack_ent_portail",
    label: "Portail cabinet",
    detail: "Accès outils contrats, brouillons CDI et conventions, hotline conseil plafonnée.",
    amountPerWeek: 8000,
  },
  {
    id: "accompagnement",
    packId: "pack_ent_accompagnement",
    label: "Accompagnement",
    detail: "Revue montages et contrats, veille affaires, interface DOJ si besoin.",
    amountPerWeek: 25000,
  },
  {
    id: "partenariat",
    packId: "pack_ent_partenariat",
    label: "Partenariat stratégique",
    detail: "Représentation prioritaire, associé référent, cellule crise selon mandat.",
    amountPerWeek: 70000,
  },
] as const;

export type HonorairesForfaitParticulierId =
  (typeof honorairesForfaitsParticulier)[number]["id"];
export type HonorairesForfaitEntrepriseId =
  (typeof honorairesForfaitsEntreprise)[number]["id"];

export function forfaitParticulierById(id: HonorairesForfaitParticulierId) {
  return honorairesForfaitsParticulier.find((f) => f.id === id);
}

export function forfaitEntrepriseById(id: HonorairesForfaitEntrepriseId) {
  return honorairesForfaitsEntreprise.find((f) => f.id === id);
}

export const honorairesConseil = [
  { id: "express", label: "Conseil express", detail: "≤ 20 min, téléphone ou orientation rapide", amount: 500 },
  { id: "standard", label: "Conseil standard", detail: "1 entretien, risques et procédure", amount: 1500 },
  { id: "ecrit", label: "Conseil écrit", detail: "Note stratégique", amount: 2500 },
] as const;

/** Mission pénale ponctuelle (hors forfait hebdomadaire). */
export const honorairesSocleGav = {
  label: "Socle garde à vue",
  detail:
    "Présence aux droits, brief client, premier échange Procureur si la situation le permet.",
  amount: 1500,
} as const;

export const honorairesPaliers = [
  {
    id: 1,
    label: "Palier 1 · Mineur",
    examples: "Revente drogue, flagrant léger, armes cat. C, vol simple",
    palierAmount: 2000,
    totalAmount: 3500,
  },
  {
    id: 2,
    label: "Palier 2 · Majeur courant",
    examples: "Possession drogue, braquage ATM / supérette, kidnapping de base",
    palierAmount: 6000,
    totalAmount: 7500,
  },
  {
    id: 3,
    label: "Palier 3 · Majeur lourd",
    examples: "Fleeca, fourgon, trafic instigateur, kidnapping aggravé",
    palierAmount: 15000,
    totalAmount: 16500,
  },
  {
    id: 4,
    label: "Palier 4 · Crime",
    examples: "Tentative meurtre, Pacific, armes cat. A, multi-chefs crime",
    palierAmount: 30000,
    totalAmount: 31500,
  },
] as const;

export const honorairesMissionPenaleLegacy = {
  socle: honorairesSocleGav,
  paliers: honorairesPaliers,
} as const;

export type HonorairesActeId = "comparution" | "plea" | "proces";

export const honorairesActesCabinet = [
  {
    id: "comparution" as const,
    label: "Comparution / déplacement",
    detail: "Audience ou déplacement pour représentation devant une juridiction.",
    amount: 8000,
  },
  {
    id: "plea" as const,
    label: "Plea",
    detail: "Transaction ou plaidoyer devant le tribunal, hors procès contradictoire complet.",
    amount: 5000,
  },
  {
    id: "proces" as const,
    label: "Procès",
    detail: "Instruction contradictoire complète devant le tribunal compétent.",
    amount: 18000,
  },
] as const;

export const honorairesBaremeCommis = {
  intro:
    "Les honoraires du cabinet sont convenus librement et se situent au-dessus du barème des avocats commis d'office devant les juridictions de San Andreas.",
  rows: [
    { id: "comparution" as const, label: "Déplacement / comparution", amount: 5000 },
    { id: "plea" as const, label: "Plea", amount: 3000 },
    { id: "proces" as const, label: "Procès", amount: 10000 },
  ],
} as const;

export const honorairesOptions = [
  "Comparution, plea et procès : suppléments distincts lorsque l'acte n'est pas couvert par le forfait hebdomadaire. Plea ou procès, pas les deux sur la même phase.",
  "Co-accusés (même opération) : +25 % sur le forfait de la semaine concernée",
  "Urgence de nuit : +500 à 1 000 $ sur la semaine concernée",
  "Mission pénale à la carte : socle GAV + palier (section mission ponctuelle), hors abonnement hebdo",
] as const;

export const honorairesExemple = {
  forfaitId: "defense" as const satisfies HonorairesForfaitParticulierId,
  acteIds: [] as const satisfies readonly HonorairesActeId[],
  label: "Exemple · Forfait Défense",
  detail: "9 000 $ / semaine, quatre semaines initiales, une comparution incluse par semaine.",
} as const;

/** Presets portail : modules engagement par forfait particulier. */
export function forfaitParticulierModules(
  id: HonorairesForfaitParticulierId,
): Record<string, boolean> {
  const comparution = id === "defense" || id === "integral";
  return { comparution, plea: false, proces: false };
}

/** Presets portail : modules engagement par forfait entreprise. */
export function forfaitEntrepriseModules(
  id: HonorairesForfaitEntrepriseId,
): Record<string, boolean> {
  if (id === "portail") {
    return {
      dojLiaison: false,
      clientNoSoloDoj: false,
      designatedSpokespersons: false,
      sectorIntelligence: false,
      regulatoryLiaison: false,
      crisisCell: false,
      mediaTraining: false,
    };
  }
  if (id === "accompagnement") {
    return {
      dojLiaison: true,
      clientNoSoloDoj: true,
      designatedSpokespersons: true,
      sectorIntelligence: true,
      regulatoryLiaison: false,
      crisisCell: false,
      mediaTraining: false,
    };
  }
  return {
    dojLiaison: true,
    clientNoSoloDoj: true,
    designatedSpokespersons: true,
    sectorIntelligence: true,
    regulatoryLiaison: true,
    crisisCell: true,
    mediaTraining: false,
  };
}

export const honorairesWeeklyPaymentSchedule = [
  {
    id: "w1",
    label: "Facturation hebdomadaire",
    kind: "percent" as const,
    value: 100,
    dueRule: "weekly" as const,
    dueWeekday: 1,
  },
];

export function forfaitParticulierLineItems(id: HonorairesForfaitParticulierId) {
  const row = forfaitParticulierById(id);
  if (!row) return [];
  return [
    {
      id: "forfait_hebdo",
      label: `Forfait hebdomadaire · ${row.label}`,
      amountUsd: row.amountPerWeek,
    },
  ];
}

export function forfaitEntrepriseLineItems(id: HonorairesForfaitEntrepriseId) {
  const row = forfaitEntrepriseById(id);
  if (!row) return [];
  return [
    {
      id: "forfait_hebdo",
      label: `Forfait hebdomadaire · ${row.label}`,
      amountUsd: row.amountPerWeek,
    },
  ];
}

export function applyForfaitParticulierParams(
  id: HonorairesForfaitParticulierId,
): Record<string, unknown> {
  return {
    dureeSemaines: honorairesDureeInitialeSemaines,
    billingCadence: "WEEKLY",
    paymentSchedule: honorairesWeeklyPaymentSchedule,
    lineItems: forfaitParticulierLineItems(id),
    modules: forfaitParticulierModules(id),
    echeancierAcomptePct: 0,
    echeancierSoldeLabel: "chaque semaine selon échéancier",
  };
}

export function applyForfaitEntrepriseParams(
  id: HonorairesForfaitEntrepriseId,
): Record<string, unknown> {
  return {
    dureeSemaines: honorairesDureeInitialeSemaines,
    billingCadence: "WEEKLY",
    paymentSchedule: honorairesWeeklyPaymentSchedule,
    lineItems: forfaitEntrepriseLineItems(id),
    modules: forfaitEntrepriseModules(id),
    echeancierAcomptePct: 0,
    echeancierSoldeLabel: "chaque semaine selon échéancier",
  };
}

export function formatUsd(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

function acteCabinetAmount(id: HonorairesActeId): number {
  const row = honorairesActesCabinet.find((a) => a.id === id);
  return row?.amount ?? 0;
}

function palierAmount(palierId: number): number {
  const tier = honorairesPaliers.find((p) => p.id === palierId);
  return tier?.palierAmount ?? 0;
}

/** Total indicatif mission ponctuelle legacy + actes judiciaires cabinet. */
export function sumHonorairesExample(
  palierId: number,
  acteIds: readonly HonorairesActeId[],
): number {
  const mission = honorairesSocleGav.amount + palierAmount(palierId);
  const judiciaire = acteIds.reduce((sum, id) => sum + acteCabinetAmount(id), 0);
  return mission + judiciaire;
}

export function forfaitExempleAmountPerWeek(): number {
  const row = forfaitParticulierById(honorairesExemple.forfaitId);
  return row?.amountPerWeek ?? 0;
}