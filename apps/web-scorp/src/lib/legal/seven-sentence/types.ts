export const SENTENCE_SCHEMA_VERSION = 3 as const;
/** Anciennes simu avec 5 paliers dossier */
export const SENTENCE_SCHEMA_VERSION_LEGACY_GLOBAL = 2 as const;

export type SevenCategory = "Contravention" | "Délit mineur" | "Délit majeur" | "Crime";

export type SevenAggravant = {
  id: string;
  infractionId: string;
  article: string;
  label: string;
  fineExtra: number;
  custodyMinutesExtra: number;
  specialNote?: string;
};

export type SevenInfraction = {
  id: string;
  article: string;
  label: string;
  category: SevenCategory;
  fineBase: number;
  custodyMinutesBase: number;
  specialNote?: string;
  aggravants: SevenAggravant[];
};

export type SentenceTierId = "min1" | "min2" | "nominal" | "aggravated" | "maximal";

export type SentenceLineInput = {
  clientLineId: string;
  infractionId: string;
  qty: number;
  aggravantIds: string[];
  attempt: boolean;
  complicity: boolean;
  lawyerPresent: boolean;
  selectedTier?: SentenceTierId;
};

export type SentenceComputeOptions = {
  globalLawyer?: boolean;
  corpusKey?: string;
};

export type SentenceLineResult = {
  clientLineId: string;
  infractionId: string;
  article: string;
  label: string;
  category: SevenCategory;
  qty: number;
  aggravantLabels: string[];
  maxFine: number;
  maxCustodyMinutes: number;
  selectedTier: SentenceTierId;
  retainedFine: number;
  retainedCustodyMinutes: number;
  tierEligible: boolean;
  tierIneligibleReason?: string;
  decisionHint: string;
  specials: string[];
};

/** v2 legacy: paliers sur total dossier */
export type SentenceTierTotals = {
  tier: SentenceTierId;
  labelFr: string;
  totalFine: number;
  totalCustodyMinutes: number;
  decisionHint: string;
  eligible: boolean;
  ineligibleReason?: string;
};

export type SentenceComputeResult = {
  schemaVersion: typeof SENTENCE_SCHEMA_VERSION;
  computeMode: "per_line";
  lines: SentenceLineResult[];
  retainedFine: number;
  retainedCustodyMinutes: number;
  maxFine: number;
  maxCustodyMinutes: number;
  flags: { judgeRequired: boolean; prosecutorConsultation: boolean };
  specials: string[];
  corpusVersion: string;
  disclaimer: string;
};

export const TIER_LABELS: Record<SentenceTierId, string> = {
  min1: "MIN 1",
  min2: "MIN 2",
  nominal: "NOMINAL",
  aggravated: "AGGRAVÉ",
  maximal: "MAXIMAL",
};