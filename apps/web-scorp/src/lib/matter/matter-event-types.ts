import type { MatterEventType } from "@khalandras/db-scorp";

export const MATTER_EVENT_LABELS: Record<MatterEventType, string> = {
  ARREST_MEA: "Mise en état d'arrestation",
  CABINET_TAKEN: "Prise en charge cabinet / appel commis",
  GAV: "Garde à vue",
  POLICE_AUDITION: "Audition police",
  PROC_INTERROGATION: "Interrogatoire (présence procureur)",
  PLEA_NEGOTIATION: "Négociation de plea",
  COMPARUTION: "Comparution tribunal",
  PROCEDURE_ADVANCED: "Autre acte procédural",
  OTHER: "Autre",
};

/** Parcours habituel commis */
export const MATTER_EVENT_HABITUAL: MatterEventType[] = [
  "ARREST_MEA",
  "CABINET_TAKEN",
  "POLICE_AUDITION",
  "PROC_INTERROGATION",
  "PLEA_NEGOTIATION",
];

export const MATTER_EVENT_MORE: MatterEventType[] = [
  "GAV",
  "COMPARUTION",
  "PROCEDURE_ADVANCED",
  "OTHER",
];

export function matterEventLabel(eventType: MatterEventType, customLabel?: string | null): string {
  if (eventType === "OTHER" && customLabel?.trim()) return customLabel.trim();
  return MATTER_EVENT_LABELS[eventType] ?? customLabel ?? "Événement";
}

export function inferEventTypeFromLegacyLabel(label: string): MatterEventType {
  const l = label.toLowerCase();
  if (/mise en état|arrestation|mea\b/i.test(l)) return "ARREST_MEA";
  if (/prise en charge|commis|appel cabinet/i.test(l)) return "CABINET_TAKEN";
  if (/garde.?à.?vue|gav\b/i.test(l)) return "GAV";
  if (/audition/i.test(l) && !/procureur|interrogatoire/i.test(l)) return "POLICE_AUDITION";
  if (/interrogatoire|procureur|audition.*proc/i.test(l)) return "PROC_INTERROGATION";
  if (/plea|négociation|negotiation/i.test(l)) return "PLEA_NEGOTIATION";
  if (/comparution/i.test(l)) return "COMPARUTION";
  if (/ouverture du dossier/i.test(l)) return "CABINET_TAKEN";
  return "OTHER";
}