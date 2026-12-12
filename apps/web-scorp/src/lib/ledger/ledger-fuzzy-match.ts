import { normalizeForSearch } from "@/lib/portal/search-normalize";
import { normalizePlate } from "@/lib/utils";
import { scorpDb } from "@khalandras/db-scorp";
import { nodeId, type LedgerNodeKind } from "@/lib/ledger/ledger-graph";

export type FuzzyMatch = {
  nodeKey: string;
  kind: LedgerNodeKind;
  label: string;
  score: number;
};

function scoreName(haystack: string, needle: string): number {
  const h = normalizeForSearch(haystack);
  const n = normalizeForSearch(needle);
  if (!n) return 0;
  if (h === n) return 1;
  if (h.includes(n)) return 0.85;
  const parts = n.split(/\s+/);
  const last = parts[parts.length - 1];
  if (last && last.length >= 3 && h.includes(last)) return 0.72;
  return 0;
}

export async function fuzzyMatchLedgerEntity(
  raw: string,
  kindHint?: LedgerNodeKind,
): Promise<FuzzyMatch | null> {
  const q = raw.trim();
  if (!q) return null;

  const plate = normalizePlate(q);
  if (plate.length >= 4) {
    const v = await scorpDb.ledgerVehicle.findFirst({
      where: { plateNormalized: { contains: plate } },
      select: { id: true, plateDisplay: true },
    });
    if (v) {
      return {
        nodeKey: nodeId("vehicle", v.id),
        kind: "vehicle",
        label: v.plateDisplay,
        score: 0.95,
      };
    }
  }

  if (!kindHint || kindHint === "person") {
    const persons = await scorpDb.ledgerPerson.findMany({
      where: {
        OR: [
          { displayName: { contains: q, mode: "insensitive" } },
          { aliases: { hasSome: [q] } },
        ],
      },
      take: 5,
    });
    let best: FuzzyMatch | null = null;
    for (const p of persons) {
      const s = Math.max(scoreName(p.displayName, q), ...p.aliases.map((a) => scoreName(a, q)));
      if (!best || s > best.score) {
        best = { nodeKey: nodeId("person", p.id), kind: "person", label: p.displayName, score: s };
      }
    }
    if (best && best.score >= 0.7) return best;
  }

  if (!kindHint || kindHint === "place") {
    const place = await scorpDb.ledgerPlace.findFirst({
      where: { label: { contains: q, mode: "insensitive" } },
    });
    if (place) {
      const s = scoreName(place.label, q);
      if (s >= 0.7) {
        return { nodeKey: nodeId("place", place.id), kind: "place", label: place.label, score: s };
      }
    }
  }

  if (!kindHint || kindHint === "group") {
    const group = await scorpDb.ledgerGroup.findFirst({
      where: { name: { contains: q, mode: "insensitive" } },
    });
    if (group) {
      const s = scoreName(group.name, q);
      if (s >= 0.7) {
        return { nodeKey: nodeId("group", group.id), kind: "group", label: group.name, score: s };
      }
    }
  }

  if (kindHint === "vehicle") {
    const vehicles = await scorpDb.ledgerVehicle.findMany({
      where: { plateDisplay: { contains: q, mode: "insensitive" } },
      take: 5,
      select: { id: true, plateDisplay: true },
    });
    let best: FuzzyMatch | null = null;
    for (const v of vehicles) {
      const s = scoreName(v.plateDisplay, q);
      if (s >= 0.85 && (!best || s > best.score)) {
        best = {
          nodeKey: nodeId("vehicle", v.id),
          kind: "vehicle",
          label: v.plateDisplay,
          score: s,
        };
      }
    }
    if (best) return best;
  }

  return null;
}

export async function listVehicleCandidatesByLabel(
  label: string,
): Promise<{ nodeKey: string; label: string }[]> {
  const q = label.trim();
  if (!q) return [];
  const rows = await scorpDb.ledgerVehicle.findMany({
    where: { plateDisplay: { contains: q.split(/\s+/)[0] ?? q, mode: "insensitive" } },
    take: 8,
    select: { id: true, plateDisplay: true },
  });
  return rows
    .filter((v) => scoreName(v.plateDisplay, q) >= 0.72)
    .map((v) => ({ nodeKey: nodeId("vehicle", v.id), label: v.plateDisplay }));
}