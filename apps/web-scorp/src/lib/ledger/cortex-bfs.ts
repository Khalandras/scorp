import type { LedgerGraphLink } from "@/lib/ledger/ledger-graph";

function endpointId(raw: string | { id?: string }): string {
  return typeof raw === "string" ? raw : (raw.id ?? "");
}

export function bfsDistances(
  startId: string | null,
  links: LedgerGraphLink[],
  maxDepth = 8,
): Map<string, number> {
  const dist = new Map<string, number>();
  if (!startId) return dist;

  const adj = new Map<string, string[]>();
  for (const l of links) {
    const a = endpointId(l.source as string | { id?: string });
    const b = endpointId(l.target as string | { id?: string });
    const la = adj.get(a) ?? [];
    la.push(b);
    adj.set(a, la);
    const lb = adj.get(b) ?? [];
    lb.push(a);
    adj.set(b, lb);
  }

  const queue: string[] = [startId];
  dist.set(startId, 0);

  while (queue.length > 0) {
    const id = queue.shift()!;
    const d = dist.get(id) ?? 0;
    if (d >= maxDepth) continue;
    for (const nb of adj.get(id) ?? []) {
      if (dist.has(nb)) continue;
      dist.set(nb, d + 1);
      queue.push(nb);
    }
  }
  return dist;
}

export type SpotlightTier = 0 | 1 | 2 | 3;

export function spotlightTier(distance: number | undefined, focusDepth: 1 | 2): SpotlightTier {
  if (distance === undefined) return 3;
  if (distance === 0) return 0;
  if (distance === 1) return 1;
  if (distance === 2 && focusDepth >= 2) return 2;
  return 3;
}

export type LinkSpotlightRank = "focus" | "rank1" | "rank2" | "rest";

export function linkSpotlightRank(
  sourceDist: number | undefined,
  targetDist: number | undefined,
  focusDepth: 1 | 2,
): LinkSpotlightRank {
  if (sourceDist === undefined || targetDist === undefined) return "rest";
  const min = Math.min(sourceDist, targetDist);
  if (min <= 0) return "focus";
  if (min === 1) return "rank1";
  if (min === 2 && focusDepth >= 2) return "rank2";
  return "rest";
}