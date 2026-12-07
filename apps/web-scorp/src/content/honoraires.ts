/** Grille indicative cabinet, convention avant mission. */

export const honorairesRedactedClause =
  "Grille interne réservée aux mandats critique / protecteur de source : palier négocié hors publication et verrouillé sous NDA cabinet.";

export const honorairesDisclaimers = [
  "Montants indicatifs à Los Santos. Convention d'honoraires écrite avant toute mission ; confirmation au premier contact selon les chefs retenus.",
  "Socle + palier couvrent la mission jusqu'à comparution ou accord avec le Bureau du Procureur, sauf options annoncées. Les actes judiciaires ci-dessous s'ajoutent lorsque l'acte a lieu.",
  "Plea et procès ne se cumulent pas sur le même dossier pour la même phase.",
] as const;

export const honorairesConseil = [
  { id: "express", label: "Conseil express", detail: "≤ 20 min, téléphone ou orientation rapide", amount: 500 },
  { id: "standard", label: "Conseil standard", detail: "1 entretien, risques et procédure", amount: 1500 },
  { id: "ecrit", label: "Conseil écrit", detail: "Note stratégique", amount: 2500 },
] as const;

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
  "Comparution, plea et procès : suppléments distincts (voir actes judiciaires). Plea ou procès, pas les deux sur la même phase.",
  "Co-accusés (même opération) : +25 % par personne sur le palier mission",
  "Urgence de nuit : +500 à 1 000 $ sur le socle",
  "Hors forfait : appel, habeas long, procès multi-audiences",
] as const;

export const honorairesExemple = {
  palierId: 2 as const,
  acteIds: ["comparution", "plea"] as const satisfies readonly HonorairesActeId[],
  label: "Exemple · Palier 2, comparution et plea",
  detail: "Socle + palier majeur courant, comparution et plea sur le même dossier.",
} as const;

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

/** Total indicatif mission + actes judiciaires cabinet. */
export function sumHonorairesExample(
  palierId: number,
  acteIds: readonly HonorairesActeId[],
): number {
  const mission = honorairesSocleGav.amount + palierAmount(palierId);
  const judiciaire = acteIds.reduce((sum, id) => sum + acteCabinetAmount(id), 0);
  return mission + judiciaire;
}