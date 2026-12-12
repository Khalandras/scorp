import type { LedgerCertainty } from "@/lib/ledger/ledger-edge-types";
import { fuzzyMatchLedgerEntity, listVehicleCandidatesByLabel } from "@/lib/ledger/ledger-fuzzy-match";
import type { LedgerNodeKind } from "@/lib/ledger/ledger-graph";
import {
  parseOrganicText,
  type OrganicAmbiguity,
  type OrganicEntity,
  type OrganicLink,
} from "@/lib/ledger/organic-parse";

export type ParseEntityDraft = {
  ref: "existing" | "new";
  kind: LedgerNodeKind;
  id?: string;
  draftLabel: string;
  score?: number;
};

export type QuickParseClause = {
  subject: ParseEntityDraft;
  object: ParseEntityDraft;
  category: import("@/lib/ledger/ledger-edge-types").LedgerEdgeCategory;
  label: string;
  certainty: LedgerCertainty;
};

export type QuickParseResult = {
  clauses: QuickParseClause[];
  entities: ParseEntityDraft[];
  warnings: string[];
  organicEntities?: OrganicEntity[];
  organicLinks?: OrganicLink[];
  ambiguities?: OrganicAmbiguity[];
};

function entityKey(e: ParseEntityDraft): string {
  return `${e.kind}:${e.ref}:${e.id ?? e.draftLabel}`;
}

export function collectEntitiesFromClauses(clauses: QuickParseClause[]): ParseEntityDraft[] {
  const map = new Map<string, ParseEntityDraft>();
  for (const c of clauses) {
    for (const e of [c.subject, c.object]) {
      map.set(entityKey(e), e);
    }
  }
  return [...map.values()];
}

export async function parseQuickParseText(
  text: string,
  defaultCertainty: LedgerCertainty = "CONFIRMED",
): Promise<QuickParseResult> {
  const organic = await parseOrganicText(
    text,
    {
      matchEntity: fuzzyMatchLedgerEntity,
      listVehicleCandidatesByLabel,
    },
    defaultCertainty,
  );

  return {
    clauses: organic.clauses,
    entities: collectEntitiesFromClauses(organic.clauses),
    warnings: organic.warnings,
    organicEntities: organic.entities,
    organicLinks: organic.links,
    ambiguities: organic.ambiguities,
  };
}