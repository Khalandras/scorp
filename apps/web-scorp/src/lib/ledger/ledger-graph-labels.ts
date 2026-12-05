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