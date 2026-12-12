import type { LedgerEdgeCategory } from "@/lib/ledger/ledger-edge-types";

/** Modèles véhicules Los Santos / GTA (formes canoniques Title Case). */
export const LS_VEHICLE_MODELS = [
  "Pigalle",
  "Sultan",
  "Kuruma",
  "Buffalo",
  "Schafter",
  "Dominator",
  "Tailgater",
  "Elegy",
  "Comet",
  "Coquette",
  "Banshee",
  "Zentorno",
  "Toros",
  "Baller",
  "Granger",
  "Cavalcade",
  "Rumpo",
  "Burrito",
  "Bati",
  "Akuma",
  "Sanchez",
  "Manchez",
  "Hakuchou",
  "Oracle",
  "Kamacho",
  "Dubsta",
  "Futo",
  "Infernus",
  "Adder",
  "T20",
] as const;

export const VEHICLE_COLOR_WORDS =
  /\b(noir|noire|blanc|blanche|gris|grise|rouge|bleu|bleue|vert|verte|jaune|mat|chromé|chromée|teinté|teintée)\b/gi;

export const VEHICLE_KEYWORDS =
  /\b(voiture|véhicule|vehicule|caisse|moto|berline|suv|fourgon|van|plaque|auto)\b/gi;

export const PLATE_REGEX_ORGANIC =
  /\b([0-9]{2}\s?[A-Z]{2,3}\s?[0-9]{3,4}|[0-9]{1,2}\s?[A-Z]{2,4}\s?[0-9]{2,4}|[0-9]{1,2}[A-Z]{3}[0-9]{3})\b/gi;

export const PLACE_PREP =
  /\b(au|à la|aux|devant|derrière|derriere|près de|pres de|proche de|vers|chez|dans le secteur de|sur|à|a)\s+/gi;

export const KNOWN_PLACES = [
  "Cabinet",
  "Quais Sud",
  "Quais sud",
  "Vespucci",
  "Pillbox",
  "Sandy Shores",
  "Paleto",
  "Paleto Bay",
  "Commissariat",
  "LSPD",
  "BCSO",
  "Gouvernement",
  "Legion Square",
  "Grove Street",
  "Davis",
  "Mission Row",
] as const;

export const GROUP_PATTERNS: { pattern: RegExp; label: string }[] = [
  { pattern: /\b(?:du groupe|de la cellule|membre de|membre du|affilié à|affilie a|travaille chez|patron de|société|societe|gang|cartel|entreprise)\s+(.+?)(?:\s*[,;.]|$)/i, label: "membre de" },
];

export type RelationPattern = {
  pattern: RegExp;
  category: LedgerEdgeCategory;
  label: string;
  targetKind?: "vehicle" | "place" | "person" | "group";
};

export const RELATION_PATTERNS: RelationPattern[] = [
  { pattern: /\b(?:est dans|monte dans|sort de|roule en|en|au volant de|passager de|conduit|utilise|garé|garée|stationné|stationnée)\b/i, category: "VEHICLE_USE", label: "Véhicule", targetKind: "vehicle" },
  { pattern: /\b(?:j'ai vu|j ai vu|vu|aperçu|aperçue|aperçus|croisé|croisée|repéré|repérée|signalé|signalée|filmé|filmée|se trouve|est à|est au|devant le|devant la|devant)\b/i, category: "OBSERVATION", label: "Observation", targetKind: "place" },
  { pattern: /\b(?:avec|accompagné de|accompagnée de|en compagnie de|parle à|rencontre|vu avec)\b/i, category: "OBSERVATION", label: "Contact", targetKind: "person" },
  { pattern: /\b(?:conduit|roule en|au volant de|utilise|possède|propriétaire de)\b/i, category: "VEHICLE_USE", label: "Véhicule", targetKind: "vehicle" },
  { pattern: /\b(?:membre de|membre du|affilié|employé|bosse pour)\b/i, category: "MEMBERSHIP", label: "Appartenance", targetKind: "group" },
  { pattern: /\b(?:vu à|vu au|habite à|QG à)\b/i, category: "LOCATION", label: "Observation", targetKind: "place" },
];

export const PERSON_NAME_REGEX =
  /\b([A-ZÀÂÄÉÈÊËÏÎÔÙÛÜÇ][a-zàâäéèêëïîôùûüç]+(?:\s+[A-ZÀÂÄÉÈÊËÏÎÔÙÛÜÇ][a-zàâäéèêëïîôùûüç]+)+)\b/g;

export const PERSON_INITIAL_REGEX = /\b([A-ZÀÂÄÉÈÊË]\.\s+[A-ZÀÂÄÉÈÊË][a-zàâäéèêëïîôùûüç]+)\b/g;