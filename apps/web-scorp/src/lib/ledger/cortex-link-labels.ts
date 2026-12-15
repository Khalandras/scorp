import type { LedgerEdgeCategory } from "@/lib/ledger/ledger-edge-types";
import type { LedgerGraphNode } from "@/lib/ledger/ledger-graph";

const SHORT: Partial<Record<LedgerEdgeCategory, string>> = {
  OBSERVATION: "Observation",
  MEMBERSHIP: "Appartenance",
  PROPERTY: "Propriété",
  VEHICLE_USE: "Véhicule",
  LOCATION: "Lieu",
  FRIENDLY: "Contact",
  ROMANTIC: "Contact",
  PARTNER: "Contact",
  FAMILY: "Famille",
  HIERARCHY: "Hiérarchie",
  CLIENT_DEFENSE: "Défense",
  RIVALRY: "Rivalité",
  FINANCIAL: "Financier",
};

export function shortEdgeLabel(category: LedgerEdgeCategory): string {
  return SHORT[category] ?? category;
}

export function nodeSubMetaLine(node: LedgerGraphNode): string | null {
  if (node.kind === "vehicle") return node.label;
  if (node.meta.matterId) return node.meta.matterId;
  return null;
}