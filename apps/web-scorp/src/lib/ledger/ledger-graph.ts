import type {
  LedgerAlertLevel,
  LedgerCertainty,
  LedgerEdgeCategory,
  LedgerObservation,
  LedgerSinceFilter,
} from "@/lib/ledger/ledger-edge-types";

export type { LedgerSinceFilter };

export type LedgerNodeKind = "person" | "vehicle" | "group" | "place" | "matter";

export type LedgerGraphNode = {
  id: string;
  kind: LedgerNodeKind;
  label: string;
  heat: number;
  meta: {
    href?: string;
    status?: string;
    matterId?: string | null;
    alertLevel?: LedgerAlertLevel;
    territoryColor?: string | null;
    territoryEnabled?: boolean;
    linkedClientRecordId?: string | null;
    linkedOrganizationId?: string | null;
    linkedMatterId?: string | null;
  };
};

export type LedgerLinkKind = "owns" | "member_of" | "matter_link" | "co_sighting";

export type LedgerGraphLink = {
  id: string;
  kind?: LedgerLinkKind;
  source: string;
  target: string;
  weight: number;
  category: LedgerEdgeCategory;
  label?: string | null;
  certainty: LedgerCertainty;
  alertLevel: LedgerAlertLevel;
  observationCount: number;
  observations?: LedgerObservation[];
  curvature?: number;
};

export type LedgerGraphPayload = {
  nodes: LedgerGraphNode[];
  links: LedgerGraphLink[];
  truncated: boolean;
  focusId: string | null;
  activeOperators?: number;
  revision?: string;
};

export type BuildLedgerGraphInput = {
  focusId?: string;
  focusKind?: LedgerNodeKind;
  depth?: number;
  q?: string;
  matterId?: string;
  organizationId?: string;
  since?: LedgerSinceFilter;
};

const MAX_NODES = 500;

export function nodeId(kind: LedgerNodeKind, rawId: string) {
  return `${kind}:${rawId}`;
}

export function parseNodeId(composite: string): { kind: LedgerNodeKind; id: string } | null {
  const i = composite.indexOf(":");
  if (i <= 0) return null;
  const kind = composite.slice(0, i) as LedgerNodeKind;
  if (!["person", "vehicle", "group", "place", "matter"].includes(kind)) return null;
  return { kind, id: composite.slice(i + 1) };
}

export function linkId(kind: LedgerLinkKind, source: string, target: string) {
  return `${kind}:${source}:${target}`;
}

export function canonicalLinkId(edgeId: string) {
  return `edge:${edgeId}`;
}

export { MAX_NODES };