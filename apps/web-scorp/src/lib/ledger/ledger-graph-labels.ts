import type { LedgerEdgeCategory } from "@/lib/ledger/ledger-edge-types";
import type { LedgerLinkKind, LedgerNodeKind } from "@/lib/ledger/ledger-graph";

export const ledgerNodeKindLabels: Record<LedgerNodeKind, string> = {
  person: "Personne",
  vehicle: "Véhicule",
  group: "Groupe",
  place: "Lieu",
  matter: "Dossier",
};

export const ledgerLinkKindLabels: Record<LedgerLinkKind, string> = {
  owns: "Propriété",
  member_of: "Appartenance",
  matter_link: "Dossier",
  co_sighting: "Observation",
};

export const ledgerEdgeCategoryLabels: Record<LedgerEdgeCategory, string> = {
  FAMILY: "Famille",
  ROMANTIC: "Romantique",
  FRIENDLY: "Amical",
  PARTNER: "Partenaire",
  HIERARCHY: "Hiérarchie",
  CLIENT_DEFENSE: "Défense / dossier",
  MEMBERSHIP: "Appartenance",
  PROPERTY: "Propriété",
  VEHICLE_USE: "Usage véhicule",
  LOCATION: "Lieu",
  RIVALRY: "Rivalité",
  FINANCIAL: "Financier",
  OBSERVATION: "Observation",
};