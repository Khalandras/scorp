import type { LedgerGraphLink, LedgerGraphNode, LedgerNodeKind } from "@/lib/ledger/ledger-graph";

export type CortexViewMode = "constellation" | "clusters" | "impact";

function linkEndpointId(raw: string): string {
  return raw;
}

export function neighborsOf(nodeId: string, links: LedgerGraphLink[]): Set<string> {
  const out = new Set<string>();
  for (const l of links) {
    if (l.source === nodeId) out.add(l.target);
    if (l.target === nodeId) out.add(l.source);
  }
  return out;
}

function buildAdjacency(links: LedgerGraphLink[]): Map<string, string[]> {
  const adj = new Map<string, string[]>();
  const push = (a: string, b: string) => {
    const list = adj.get(a) ?? [];
    list.push(b);
    adj.set(a, list);
  };
  for (const l of links) {
    push(l.source, l.target);
    push(l.target, l.source);
  }
  return adj;
}

/** Chemins les plus courts (BFS) entre deux nœuds. */
export function intersectionHighlight(
  nodeA: string,
  nodeB: string,
  links: LedgerGraphLink[],
): Set<string> {
  if (nodeA === nodeB) return new Set([nodeA]);
  const adj = buildAdjacency(links);
  const parent = new Map<string, string>();
  const queue = [nodeA];
  parent.set(nodeA, nodeA);
  let found = false;
  while (queue.length > 0) {
    const id = queue.shift()!;
    if (id === nodeB) {
      found = true;
      break;
    }
    for (const nb of adj.get(id) ?? []) {
      if (parent.has(nb)) continue;
      parent.set(nb, id);
      queue.push(nb);
    }
  }
  if (!found) {
    const na = neighborsOf(nodeA, links);
    const nb = neighborsOf(nodeB, links);
    const common = new Set<string>([nodeA, nodeB]);
    for (const id of na) if (nb.has(id)) common.add(id);
    return common;
  }
  const path = new Set<string>();
  let cur: string | undefined = nodeB;
  while (cur && cur !== nodeA) {
    path.add(cur);
    cur = parent.get(cur);
  }
  path.add(nodeA);
  return path;
}

export function filterGraphByHiddenKinds(
  nodes: LedgerGraphNode[],
  links: LedgerGraphLink[],
  hidden: Set<LedgerNodeKind>,
): { nodes: LedgerGraphNode[]; links: LedgerGraphLink[] } {
  if (hidden.size === 0) return { nodes, links };
  const kept = new Set(nodes.filter((n) => !hidden.has(n.kind)).map((n) => n.id));
  return {
    nodes: nodes.filter((n) => kept.has(n.id)),
    links: links.filter((l) => kept.has(l.source) && kept.has(l.target)),
  };
}

export function clusterViewFilter(
  nodes: LedgerGraphNode[],
  links: LedgerGraphLink[],
): { nodes: LedgerGraphNode[]; links: LedgerGraphLink[] } {
  const groupIds = new Set(nodes.filter((n) => n.kind === "group").map((n) => n.id));
  if (groupIds.size === 0) return { nodes, links };
  const kept = new Set<string>(groupIds);
  for (const l of links) {
    const sid = linkEndpointId(l.source);
    const tid = linkEndpointId(l.target);
    if (groupIds.has(sid)) kept.add(tid);
    if (groupIds.has(tid)) kept.add(sid);
  }
  return {
    nodes: nodes.filter((n) => kept.has(n.id)),
    links: links.filter((l) => kept.has(l.source) && kept.has(l.target)),
  };
}