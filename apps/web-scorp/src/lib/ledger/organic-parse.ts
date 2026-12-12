import type { LedgerCertainty, LedgerEdgeCategory } from "@/lib/ledger/ledger-edge-types";
import type { LedgerNodeKind } from "@/lib/ledger/ledger-graph";
import type { FuzzyMatch } from "@/lib/ledger/ledger-fuzzy-match";
import type { QuickParseClause, ParseEntityDraft } from "@/lib/ledger/quick-parse";
import {
  GROUP_PATTERNS,
  KNOWN_PLACES,
  LS_VEHICLE_MODELS,
  PERSON_INITIAL_REGEX,
  PERSON_NAME_REGEX,
  PLACE_PREP,
  PLATE_REGEX_ORGANIC,
  VEHICLE_COLOR_WORDS,
  VEHICLE_KEYWORDS,
} from "@/lib/ledger/organic-parse-lexicon";
import { LEXICON_PATTERNS } from "@/lib/ledger/quick-parse-lexicon";
import { normalizePlate } from "@/lib/utils";

export type EntityStatus = "existing" | "new" | "new_no_plate";

export type OrganicEntity = {
  localId: string;
  kind: LedgerNodeKind | "unknown";
  draftLabel: string;
  ref: "existing" | "new";
  id?: string;
  plate?: string;
  status: EntityStatus;
  mergeCandidates?: { nodeKey: string; label: string }[];
};

export type OrganicLink = {
  localId: string;
  fromLocalId: string;
  toLocalId: string;
  category: LedgerEdgeCategory;
  label: string;
  certainty: LedgerCertainty;
};

export type OrganicAmbiguity = {
  localId: string;
  segment: string;
};

export type OrganicParseResult = {
  entities: OrganicEntity[];
  links: OrganicLink[];
  ambiguities: OrganicAmbiguity[];
  clauses: QuickParseClause[];
  warnings: string[];
};

export type OrganicParseDeps = {
  matchEntity: (raw: string, kindHint?: LedgerNodeKind) => Promise<FuzzyMatch | null>;
  listVehicleCandidatesByLabel?: (label: string) => Promise<{ nodeKey: string; label: string }[]>;
};

let idSeq = 0;
function nextLocalId(prefix: string): string {
  idSeq += 1;
  return `${prefix}_${idSeq}`;
}

function resetIds() {
  idSeq = 0;
}

function titleVehicleLabel(model: string, color?: string): string {
  const c = color?.trim();
  if (!c) return model;
  const cap = c.charAt(0).toUpperCase() + c.slice(1).toLowerCase();
  return `${model} ${cap}`;
}

function maskSpan(text: string, start: number, end: number, replacement = " "): string {
  return text.slice(0, start) + replacement.repeat(Math.max(0, end - start)) + text.slice(end);
}

function findVehicleDescriptors(text: string): { label: string; start: number; end: number }[] {
  const lower = text.toLowerCase();
  const hits: { label: string; start: number; end: number }[] = [];

  for (const model of LS_VEHICLE_MODELS) {
    const re = new RegExp(`\\b${model}\\b`, "gi");
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      let end = m.index + m[0].length;
      const tail = text.slice(end, end + 24);
      const colorM = tail.match(VEHICLE_COLOR_WORDS);
      if (colorM?.[0]) {
        end += colorM.index! + colorM[0].length;
      }
      const label = titleVehicleLabel(model, colorM?.[0]);
      hits.push({ label, start: m.index, end });
    }
  }

  const kw = /\b(?:une|un|la|le)\s+((?:voiture|véhicule|vehicule|moto|berline|suv|fourgon|van)\s+)?([a-zàâäéèêëïîôùûüç]+(?:\s+[a-zàâäéèêëïîôùûüç]+)?)/gi;
  let km: RegExpExecArray | null;
  while ((km = kw.exec(text)) !== null) {
    const frag = km[2]?.trim();
    if (!frag) continue;
    const modelHit = LS_VEHICLE_MODELS.find((m) => frag.toLowerCase().startsWith(m.toLowerCase()));
    if (modelHit) {
      const colorPart = frag.slice(modelHit.length).trim();
      const label = titleVehicleLabel(modelHit, colorPart || undefined);
      hits.push({ label, start: km.index, end: km.index + km[0].length });
    }
  }

  hits.sort((a, b) => a.start - b.start);
  const merged: typeof hits = [];
  for (const h of hits) {
    const last = merged[merged.length - 1];
    if (last && h.start < last.end) continue;
    merged.push(h);
  }
  return merged;
}

function findPlaces(text: string): { label: string; start: number; end: number }[] {
  const hits: { label: string; start: number; end: number }[] = [];
  for (const place of KNOWN_PLACES) {
    const re = new RegExp(`\\b${place.replace(/\s+/g, "\\s+")}\\b`, "gi");
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      hits.push({ label: place.replace(/\s+/g, " "), start: m.index, end: m.index + m[0].length });
    }
  }
  const prepRe = new RegExp(
    `(?:${PLACE_PREP.source})([A-ZÀÂÄÉÈÊËÏÎÔÙÛÜÇ][a-zàâäéèêëïîôùûüç]+(?:\\s+[A-Za-zàâäéèêëïîôùûüç]+)*)`,
    "gi",
  );
  let pm: RegExpExecArray | null;
  while ((pm = prepRe.exec(text)) !== null) {
    const label = pm[1]?.trim();
    if (!label) continue;
    if (KNOWN_PLACES.some((k) => k.toLowerCase() === label.toLowerCase())) continue;
    hits.push({ label, start: pm.index, end: pm.index + pm[0].length });
  }
  return hits;
}

function findPersons(text: string): { label: string; start: number; end: number }[] {
  const hits: { label: string; start: number; end: number }[] = [];
  const nameRe = new RegExp(PERSON_NAME_REGEX.source, "g");
  let m: RegExpExecArray | null;
  while ((m = nameRe.exec(text)) !== null) {
    hits.push({ label: m[1]!, start: m.index, end: m.index + m[0].length });
  }
  const initRe = new RegExp(PERSON_INITIAL_REGEX.source, "g");
  while ((m = initRe.exec(text)) !== null) {
    hits.push({ label: m[1]!, start: m.index, end: m.index + m[0].length });
  }
  return hits;
}

function entityToDraft(e: OrganicEntity): ParseEntityDraft {
  return {
    ref: e.ref,
    kind: e.kind === "unknown" ? "person" : e.kind,
    id: e.id,
    draftLabel: e.draftLabel,
  };
}

function organicToClauses(entities: OrganicEntity[], links: OrganicLink[]): QuickParseClause[] {
  const byId = new Map(entities.map((e) => [e.localId, e]));
  return links
    .map((l) => {
      const subject = byId.get(l.fromLocalId);
      const object = byId.get(l.toLocalId);
      if (!subject || !object || subject.kind === "unknown" || object.kind === "unknown") return null;
      return {
        subject: entityToDraft(subject),
        object: entityToDraft(object),
        category: l.category,
        label: l.label,
        certainty: l.certainty,
      };
    })
    .filter((c): c is QuickParseClause => c !== null);
}

function splitClauses(text: string): string[] {
  return text
    .split(/\s*,\s*|\s+puis\s+|\s+et\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

function extractAfterPreposition(clause: string): string {
  const m = clause.match(/\b(?:à|au|aux|chez|de|du|des|pour|avec|en|sur|la|le|une|un)\s+(.+)$/i);
  return (m?.[1] ?? clause).trim();
}

async function ensureEntity(
  entities: OrganicEntity[],
  deps: OrganicParseDeps,
  rawLabel: string,
  kind: LedgerNodeKind,
  opts?: { plateVehicle?: boolean; noPlateVehicle?: boolean },
): Promise<OrganicEntity> {
  const label = rawLabel.trim();
  if (!label) {
    const fallback = entities.find((e) => e.kind === "person");
    if (fallback) return fallback;
  }
  const hit = entities.find(
    (e) => e.kind === kind && e.draftLabel.toLowerCase() === label.toLowerCase(),
  );
  if (hit) return hit;

  if (kind === "vehicle" && opts?.noPlateVehicle) {
    const localId = nextLocalId("ent");
    const candidates = deps.listVehicleCandidatesByLabel
      ? await deps.listVehicleCandidatesByLabel(label)
      : [];
    const ent: OrganicEntity = {
      localId,
      kind: "vehicle",
      draftLabel: label,
      ref: "new",
      status: "new_no_plate",
      mergeCandidates: candidates.length ? candidates : undefined,
    };
    entities.push(ent);
    return ent;
  }

  const match = await deps.matchEntity(label, kind);
  if (kind === "vehicle" && !opts?.plateVehicle && !label.match(/[0-9]{2}/)) {
    return ensureEntity(entities, deps, label, "vehicle", { noPlateVehicle: true });
  }

  const localId = nextLocalId("ent");
  const ent: OrganicEntity = {
    localId,
    kind,
    draftLabel: match?.label ?? label,
    ref: match && (kind !== "person" || match.score >= 0.7) ? "existing" : "new",
    id: match && (kind !== "person" || match.score >= 0.7) ? match.nodeKey.split(":")[1] : undefined,
    status: match && (kind !== "person" || match.score >= 0.7) ? "existing" : "new",
  };
  if (kind === "vehicle" && opts?.plateVehicle) {
    ent.plate = normalizePlate(label);
  }
  entities.push(ent);
  return ent;
}

async function deduceLinksFromLexicon(
  raw: string,
  entities: OrganicEntity[],
  deps: OrganicParseDeps,
  defaultCertainty: LedgerCertainty,
): Promise<OrganicLink[]> {
  const links: OrganicLink[] = [];
  const parts = splitClauses(raw);
  const segments = parts.length > 0 ? parts : [raw];
  const plateRe = new RegExp(PLATE_REGEX_ORGANIC.source, "gi");

  for (const part of segments) {
    const clause = part;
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
    if (!hit) continue;

    const verbIdx = verbMatched ? clause.indexOf(verbMatched) : -1;
    const beforeVerb =
      verbIdx > 0 ? clause.slice(0, verbIdx).trim() : clause.split(hit.label)[0]?.trim() ?? "";
    let subjectLabel =
      beforeVerb.replace(/\s+$/g, "").trim() ||
      clause.match(/^([A-ZÀÂÄÉÈÊËÏÎÔÙÛÜÇ][a-zàâäéèêëïîôùûüç''-]+(?:\s+[A-ZÀÂÄÉÈÊËÏÎÔÙÛÜÇ][a-zàâäéèêëïîôùûüç''-]+)?)/)?.[1] ||
      "Sujet";

    const plates = [...clause.matchAll(plateRe)].map((m) => m[0]?.trim()).filter(Boolean);
    let objectRaw = plates[0] ?? "";
    if (!objectRaw && verbIdx >= 0) {
      objectRaw = clause
        .slice(verbIdx + verbMatched.length)
        .trim()
        .replace(/^(?:la|le|les|l'|une|un|des)\s+/i, "")
        .trim();
    }
    if (!objectRaw) objectRaw = extractAfterPreposition(clause);

    const groupMatch = clause.match(/\b(?:du groupe|de la cellule|de l'organisation)\s+(.+?)(?:\s*$|,)/i);
    if (groupMatch?.[1] && hit.targetKindHint === "group") {
      objectRaw = groupMatch[1].trim();
    }
    if (hit.label === "avec" && verbIdx >= 0) {
      const afterAvec = clause.slice(verbIdx + verbMatched.length).trim();
      const avecTarget = afterAvec.split(/\s+du groupe\s+/i)[0]?.trim();
      if (avecTarget) objectRaw = avecTarget;
    }

    for (const v of findVehicleDescriptors(clause)) {
      if (!objectRaw || objectRaw.length < 2) objectRaw = v.label;
    }

    const subject = await ensureEntity(entities, deps, subjectLabel, "person");
    const objectKind: LedgerNodeKind = plates.length
      ? "vehicle"
      : hit.targetKindHint ?? "person";
    const object = await ensureEntity(entities, deps, objectRaw, objectKind, {
      plateVehicle: plates.length > 0,
      noPlateVehicle: objectKind === "vehicle" && plates.length === 0,
    });

    links.push({
      localId: nextLocalId("lnk"),
      fromLocalId: subject.localId,
      toLocalId: object.localId,
      category: hit.category,
      label: hit.label,
      certainty: defaultCertainty,
    });
  }

  return links;
}

function telegraphicLinks(
  entities: OrganicEntity[],
  certainty: LedgerCertainty,
): OrganicLink[] {
  const links: OrganicLink[] = [];
  const persons = entities.filter((e) => e.kind === "person");
  const vehicles = entities.filter((e) => e.kind === "vehicle");
  const places = entities.filter((e) => e.kind === "place");
  for (const p of persons) {
    for (const v of vehicles) {
      links.push({
        localId: nextLocalId("lnk"),
        fromLocalId: p.localId,
        toLocalId: v.localId,
        category: "VEHICLE_USE",
        label: "Véhicule",
        certainty,
      });
    }
    for (const pl of places) {
      links.push({
        localId: nextLocalId("lnk"),
        fromLocalId: p.localId,
        toLocalId: pl.localId,
        category: "OBSERVATION",
        label: "Observation",
        certainty,
      });
    }
  }
  for (const v of vehicles) {
    for (const pl of places) {
      links.push({
        localId: nextLocalId("lnk"),
        fromLocalId: v.localId,
        toLocalId: pl.localId,
        category: "LOCATION",
        label: "Observation",
        certainty,
      });
    }
  }
  return links;
}

export async function parseOrganicText(
  text: string,
  deps: OrganicParseDeps,
  defaultCertainty: LedgerCertainty = "CONFIRMED",
): Promise<OrganicParseResult> {
  resetIds();
  const warnings: string[] = [];
  const raw = text.trim();
  if (!raw) {
    return { entities: [], links: [], ambiguities: [], clauses: [], warnings };
  }

  const entities: OrganicEntity[] = [];
  let scratch = raw;

  const plates: { plate: string; start: number; end: number }[] = [];
  const plateRe = new RegExp(PLATE_REGEX_ORGANIC.source, "gi");
  let pm: RegExpExecArray | null;
  while ((pm = plateRe.exec(raw)) !== null) {
    plates.push({ plate: pm[0].replace(/\s+/g, " ").trim(), start: pm.index, end: pm.index + pm[0].length });
  }

  for (const pl of plates) {
    const normalized = normalizePlate(pl.plate);
    const match = await deps.matchEntity(pl.plate, "vehicle");
    const localId = nextLocalId("ent");
    if (match && match.kind === "vehicle") {
      entities.push({
        localId,
        kind: "vehicle",
        draftLabel: match.label,
        ref: "existing",
        id: match.nodeKey.split(":")[1],
        plate: normalized,
        status: "existing",
      });
    } else {
      entities.push({
        localId,
        kind: "vehicle",
        draftLabel: pl.plate,
        ref: "new",
        plate: normalized,
        status: "new",
      });
    }
    scratch = maskSpan(scratch, pl.start, pl.end);
  }

  const vehicleDesc = findVehicleDescriptors(raw);
  for (const v of vehicleDesc) {
    if (entities.some((e) => e.kind === "vehicle" && e.draftLabel.toLowerCase() === v.label.toLowerCase())) {
      continue;
    }
    const localId = nextLocalId("ent");
    const candidates = deps.listVehicleCandidatesByLabel
      ? await deps.listVehicleCandidatesByLabel(v.label)
      : [];
    entities.push({
      localId,
      kind: "vehicle",
      draftLabel: v.label,
      ref: "new",
      status: "new_no_plate",
      mergeCandidates: candidates.length > 0 ? candidates : undefined,
    });
    scratch = maskSpan(scratch, v.start, v.end);
  }

  for (const pl of findPlaces(raw)) {
    if (entities.some((e) => e.kind === "place" && e.draftLabel.toLowerCase() === pl.label.toLowerCase())) {
      continue;
    }
    const match = await deps.matchEntity(pl.label, "place");
    const localId = nextLocalId("ent");
    entities.push({
      localId,
      kind: "place",
      draftLabel: match?.label ?? pl.label,
      ref: match ? "existing" : "new",
      id: match?.nodeKey.split(":")[1],
      status: match ? "existing" : "new",
    });
  }

  for (const row of GROUP_PATTERNS) {
    const gm = raw.match(row.pattern);
    if (gm?.[1]) {
      const label = gm[1].trim();
      if (!entities.some((e) => e.kind === "group" && e.draftLabel.toLowerCase() === label.toLowerCase())) {
        const match = await deps.matchEntity(label, "group");
        entities.push({
          localId: nextLocalId("ent"),
          kind: "group",
          draftLabel: match?.label ?? label,
          ref: match ? "existing" : "new",
          id: match?.nodeKey.split(":")[1],
          status: match ? "existing" : "new",
        });
      }
    }
  }

  for (const p of findPersons(raw)) {
    if (entities.some((e) => e.kind === "person" && e.draftLabel.toLowerCase() === p.label.toLowerCase())) {
      continue;
    }
    const match = await deps.matchEntity(p.label, "person");
    entities.push({
      localId: nextLocalId("ent"),
      kind: "person",
      draftLabel: match?.label ?? p.label,
      ref: match && match.score >= 0.7 ? "existing" : "new",
      id: match && match.score >= 0.7 ? match.nodeKey.split(":")[1] : undefined,
      status: match && match.score >= 0.7 ? "existing" : "new",
    });
  }

  const parts = raw.split(/\s*,\s*|\s+puis\s+|\s+et\s+/i).map((s) => s.trim()).filter(Boolean);
  const ambiguities: OrganicAmbiguity[] = [];
  for (const part of parts) {
    const cleaned = part
      .replace(VEHICLE_KEYWORDS, "")
      .replace(PLACE_PREP, "")
      .trim();
    if (cleaned.length < 3) continue;
    const covered = entities.some(
      (e) =>
        cleaned.toLowerCase().includes(e.draftLabel.toLowerCase()) ||
        e.draftLabel.toLowerCase().includes(cleaned.toLowerCase()),
    );
    if (!covered && !/[0-9]{2}\s?[A-Z]/i.test(cleaned)) {
      const localId = nextLocalId("amb");
      ambiguities.push({ localId, segment: cleaned });
      entities.push({
        localId,
        kind: "unknown",
        draftLabel: cleaned,
        ref: "new",
        status: "new",
      });
    }
  }

  let linkList = await deduceLinksFromLexicon(raw, entities, deps, defaultCertainty);

  const uniqueLinks = new Map<string, OrganicLink>();
  for (const l of linkList) {
    uniqueLinks.set(`${l.fromLocalId}:${l.toLocalId}:${l.category}`, l);
  }
  linkList = [...uniqueLinks.values()];

  if (linkList.length === 0) {
    linkList = telegraphicLinks(entities, defaultCertainty);
  }

  const clauses = organicToClauses(
    entities.filter((e) => e.kind !== "unknown"),
    linkList,
  );

  return {
    entities,
    links: linkList,
    ambiguities,
    clauses,
    warnings,
  };
}
