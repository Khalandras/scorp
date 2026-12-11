import type { LedgerLinkKind, LedgerNodeKind } from "@/lib/ledger/ledger-graph";
import type { LedgerEdgeCategory } from "@/lib/ledger/ledger-edge-types";

export type LinkNodeRef = { id: string; kind: LedgerNodeKind };

export function allowedLinkKinds(a: LinkNodeRef, b: LinkNodeRef): LedgerLinkKind[] {
  if (a.id === b.id) return [];

  const kinds = new Set<LedgerLinkKind>();
  const pair = new Set([a.kind, b.kind]);

  if (pair.has("person") && pair.has("vehicle")) {
    kinds.add("owns");
    kinds.add("co_sighting");
  }
  if (pair.has("person") && pair.has("group")) {
    kinds.add("member_of");
  }
  if (pair.has("matter") && (pair.has("person") || pair.has("vehicle"))) {
    kinds.add("matter_link");
  }

  const sighting: LedgerNodeKind[] = ["person", "vehicle", "place"];
  if (sighting.includes(a.kind) && sighting.includes(b.kind)) {
    kinds.add("co_sighting");
  }

  return [...kinds];
}

const PAIR_CATEGORIES: Partial<Record<string, LedgerEdgeCategory[]>> = {
  "person|person": [
    "FAMILY",
    "ROMANTIC",
    "FRIENDLY",
    "PARTNER",
    "HIERARCHY",
    "RIVALRY",
    "FINANCIAL",
    "OBSERVATION",
    "LOCATION",
  ],
  "person|vehicle": ["PROPERTY", "VEHICLE_USE", "OBSERVATION", "LOCATION"],
  "person|group": ["MEMBERSHIP", "HIERARCHY", "OBSERVATION"],
  "person|place": ["LOCATION", "OBSERVATION"],
  "person|matter": ["CLIENT_DEFENSE"],
  "vehicle|place": ["LOCATION", "OBSERVATION"],
  "vehicle|matter": ["CLIENT_DEFENSE", "OBSERVATION"],
  "group|place": ["LOCATION"],
  "group|group": ["RIVALRY", "PARTNER", "FINANCIAL"],
  "matter|place": ["LOCATION"],
};

const KIND_ORDER: LedgerNodeKind[] = ["person", "vehicle", "group", "place", "matter"];

function pairKey(a: LedgerNodeKind, b: LedgerNodeKind): string {
  const ia = KIND_ORDER.indexOf(a);
  const ib = KIND_ORDER.indexOf(b);
  const [first, second] = ia <= ib ? [a, b] : [b, a];
  return `${first}|${second}`;
}

export function allowedEdgeCategories(
  a: LinkNodeRef,
  b: LinkNodeRef,
): LedgerEdgeCategory[] {
  if (a.id === b.id) return [];
  const key = pairKey(a.kind, b.kind);
  return PAIR_CATEGORIES[key] ?? ["OBSERVATION"];
}

export function orderedForOwns(
  aKind: LedgerNodeKind,
  aId: string,
  bKind: LedgerNodeKind,
  bId: string,
): { personId: string; vehicleId: string } | null {
  if (aKind === "person" && bKind === "vehicle") return { personId: aId, vehicleId: bId };
  if (aKind === "vehicle" && bKind === "person") return { personId: bId, vehicleId: aId };
  return null;
}

export function orderedForMemberOf(
  aKind: LedgerNodeKind,
  aId: string,
  bKind: LedgerNodeKind,
  bId: string,
): { personId: string; groupId: string } | null {
  if (aKind === "person" && bKind === "group") return { personId: aId, groupId: bId };
  if (aKind === "group" && bKind === "person") return { personId: bId, groupId: aId };
  return null;
}

export function matterAndEntity(
  aKind: LedgerNodeKind,
  aId: string,
  bKind: LedgerNodeKind,
  bId: string,
): { matterId: string; entityKind: "person" | "vehicle"; entityId: string } | null {
  if (aKind === "matter" && (bKind === "person" || bKind === "vehicle")) {
    return { matterId: aId, entityKind: bKind, entityId: bId };
  }
  if (bKind === "matter" && (aKind === "person" || aKind === "vehicle")) {
    return { matterId: bId, entityKind: aKind, entityId: aId };
  }
  return null;
}

export function sightingIdsFromPair(
  aKind: LedgerNodeKind,
  aId: string,
  bKind: LedgerNodeKind,
  bId: string,
): {
  personId: string | null;
  relatedPersonId: string | null;
  vehicleId: string | null;
  placeId: string | null;
} {
  const ids = {
    personId: null as string | null,
    relatedPersonId: null as string | null,
    vehicleId: null as string | null,
    placeId: null as string | null,
  };
  const rawA = aId.includes(":") ? aId.split(":").slice(1).join(":") : aId;
  const rawB = bId.includes(":") ? bId.split(":").slice(1).join(":") : bId;

  if (aKind === "person" && bKind === "person") {
    ids.personId = rawA;
    ids.relatedPersonId = rawB;
    return ids;
  }

  for (const [kind, rawId] of [
    [aKind, rawA],
    [bKind, rawB],
  ] as const) {
    if (kind === "person") ids.personId = rawId;
    if (kind === "vehicle") ids.vehicleId = rawId;
    if (kind === "place") ids.placeId = rawId;
  }
  return ids;
}