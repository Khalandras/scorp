import type { LedgerCertainty, LedgerEdgeCategory } from "@/lib/ledger/ledger-edge-types";
import { LEXICON_PATTERNS, PLATE_REGEX } from "@/lib/ledger/quick-parse-lexicon";
import { fuzzyMatchLedgerEntity } from "@/lib/ledger/ledger-fuzzy-match";
import type { LedgerNodeKind } from "@/lib/ledger/ledger-graph";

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
  category: LedgerEdgeCategory;
  label: string;
  certainty: LedgerCertainty;
};

export type QuickParseResult = {
  clauses: QuickParseClause[];
  entities: ParseEntityDraft[];
  warnings: string[];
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

function splitClauses(text: string): string[] {
  return text
    .split(/\s*,\s*|\s+puis\s+|\s+et\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

function extractAfterPreposition(clause: string): string {
  const m = clause.match(/\b(?:à|au|aux|chez|de|du|des|pour|avec|en|sur)\s+(.+)$/i);
  return (m?.[1] ?? clause).trim();
}

export async function parseQuickParseText(
  text: string,
  defaultCertainty: LedgerCertainty = "CONFIRMED",
): Promise<QuickParseResult> {
  const warnings: string[] = [];
  const clauses: QuickParseClause[] = [];
  const parts = splitClauses(text);
  let currentSubject: ParseEntityDraft | null = null;

  for (const part of parts) {
    let clause = part;
    if (/^\s*(il|elle)\s+/i.test(clause) && currentSubject) {
      clause = clause.replace(/^\s*(il|elle)\s+/i, `${currentSubject.draftLabel} `);
      warnings.push("Pronom résolu sur le sujet courant (rumeur conseillée).");
    }

    const plates = [...clause.matchAll(PLATE_REGEX)].map((m) => m[1] ?? "").filter(Boolean);
    let hit: (typeof LEXICON_PATTERNS)[number]["hit"] | null = null;
    let verbMatched = "";
    for (const row of LEXICON_PATTERNS) {
      const m = clause.match(row.pattern);
      if (m?.[0]) {
        hit = row.hit;
        verbMatched = m[0];
        break;
      }
    }
    if (!hit) {
      warnings.push(`Clause sans verbe reconnu : ${clause.slice(0, 60)}`);
      continue;
    }

    const verbIdx = verbMatched ? clause.indexOf(verbMatched) : -1;
    const beforeVerb =
      verbIdx > 0 ? clause.slice(0, verbIdx).trim() : clause.split(hit.label)[0]?.trim() ?? clause;
    const subjectLabel = beforeVerb.replace(/\s+$/g, "").trim() || currentSubject?.draftLabel || "Sujet";
    let objectRaw = plates[0] ?? extractAfterPreposition(clause);
    const groupMatch = clause.match(/\b(?:du groupe|de la cellule|de l'organisation)\s+(.+?)(?:\s*$|,)/i);
    if (groupMatch?.[1] && hit.targetKindHint === "group") {
      objectRaw = groupMatch[1].trim();
    }
    if (hit.label === "avec" && verbIdx >= 0) {
      const afterAvec = clause.slice(verbIdx + verbMatched.length).trim();
      const avecTarget = afterAvec.split(/\s+du groupe\s+/i)[0]?.trim();
      if (avecTarget) objectRaw = avecTarget;
    }

    const subjectMatch = await fuzzyMatchLedgerEntity(subjectLabel, "person");
    const subject: ParseEntityDraft = subjectMatch
      ? {
          ref: "existing",
          kind: subjectMatch.kind,
          id: subjectMatch.nodeKey.split(":")[1],
          draftLabel: subjectMatch.label,
          score: subjectMatch.score,
        }
      : { ref: "new", kind: "person", draftLabel: subjectLabel };

    const objectKind: LedgerNodeKind = plates.length
      ? "vehicle"
      : hit.targetKindHint ?? "person";
    const objectMatch = await fuzzyMatchLedgerEntity(objectRaw, objectKind);
    const object: ParseEntityDraft = objectMatch
      ? {
          ref: "existing",
          kind: objectMatch.kind,
          id: objectMatch.nodeKey.split(":")[1],
          draftLabel: objectMatch.label,
          score: objectMatch.score,
        }
      : { ref: "new", kind: objectKind, draftLabel: objectRaw };

    currentSubject = subject;
    clauses.push({
      subject,
      object,
      category: hit.category,
      label: hit.label,
      certainty: /il|elle/i.test(part) ? "RUMOR" : defaultCertainty,
    });
  }

  return { clauses, entities: collectEntitiesFromClauses(clauses), warnings };
}