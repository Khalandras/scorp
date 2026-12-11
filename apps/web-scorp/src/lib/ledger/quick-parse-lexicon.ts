import type { LedgerEdgeCategory } from "@/lib/ledger/ledger-edge-types";

export type LexiconHit = {
  category: LedgerEdgeCategory;
  label: string;
  targetKindHint?: "person" | "vehicle" | "place" | "group" | "matter";
};

export const LEXICON_PATTERNS: { pattern: RegExp; hit: LexiconHit }[] = [
  { pattern: /\b(conduit|roule en|au volant de|utilise)\b/i, hit: { category: "VEHICLE_USE", label: "conduit", targetKindHint: "vehicle" } },
  {
    pattern: /\b(possède|propriétaire de|a acheté)/i,
    hit: { category: "PROPERTY", label: "possède", targetKindHint: "vehicle" },
  },
  {
    pattern: /\b(vu à|vu au|aperçu[e]? à|croisé[e]? à|repéré[e]? à|habite à|loge à|basé[e]? à|QG à)/i,
    hit: { category: "LOCATION", label: "vu à", targetKindHint: "place" },
  },
  {
    pattern: /\b(membre de|membre du|bosse pour|employé[e]? de|affilié[e]? à|agent de)/i,
    hit: { category: "MEMBERSHIP", label: "membre de", targetKindHint: "group" },
  },
  { pattern: /\b(dirige|patron de|pdg de|chef de|leader de|contrôle|lieutenant de)\b/i, hit: { category: "HIERARCHY", label: "dirige", targetKindHint: "group" } },
  { pattern: /\b(frère de|sœur de|père de|mère de|famille de|cousin de|cousine de)\b/i, hit: { category: "FAMILY", label: "famille", targetKindHint: "person" } },
  {
    pattern: /\b(marié[e]? à|époux de|épouse de|en couple avec|sort avec|amant de|maîtresse de|ex de)/i,
    hit: { category: "ROMANTIC", label: "couple", targetKindHint: "person" },
  },
  {
    pattern: /\b(ami avec|pote avec|proche de|allié[e]? à|soutient|protège)/i,
    hit: { category: "FRIENDLY", label: "ami", targetKindHint: "person" },
  },
  { pattern: /\b(rival de|ennemi de|en guerre avec|menace|traque|enquête sur)\b/i, hit: { category: "RIVALRY", label: "rival", targetKindHint: "person" } },
  {
    pattern: /\b(associé[e]? à|partenaire de|deale avec|finance|doit de l'argent à)/i,
    hit: { category: "FINANCIAL", label: "finance", targetKindHint: "person" },
  },
  { pattern: /\b(avocat de|défendu par|représenté par|client de|lié au dossier)\b/i, hit: { category: "CLIENT_DEFENSE", label: "défense", targetKindHint: "matter" } },
  { pattern: /\b(informateur de|indic de|balance de)\b/i, hit: { category: "OBSERVATION", label: "informateur", targetKindHint: "person" } },
  { pattern: /\bavec\s+/i, hit: { category: "OBSERVATION", label: "avec", targetKindHint: "person" } },
  {
    pattern: /\b(du groupe|de la cellule|de l'organisation)\s+/i,
    hit: { category: "MEMBERSHIP", label: "membre de", targetKindHint: "group" },
  },
];

export const PLATE_REGEX = /\b([0-9]{1,2}\s?[A-Z]{2,4}\s?[0-9]{2,4}|[0-9]{1,2}[A-Z]{3}[0-9]{3})\b/gi;