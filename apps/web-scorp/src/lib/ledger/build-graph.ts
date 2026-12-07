import { scorpDb } from "@khalandras/db-scorp";
import {
  type BuildLedgerGraphInput,
  type LedgerGraphLink,
  type LedgerGraphNode,
  type LedgerGraphPayload,
  type LedgerLinkKind,
  type LedgerNodeKind,
  MAX_NODES,
  linkId,
  nodeId,
  parseNodeId,
} from "@/lib/ledger/ledger-graph";

type Ref = { kind: LedgerNodeKind; id: string };

function heatScore(updatedAt: Date, sightingCount30d: number, hasMatter: boolean) {
  const ageMs = Date.now() - updatedAt.getTime();
  const recency = Math.max(0, 1 - ageMs / (90 * 24 * 60 * 60 * 1000));
  const sightings = Math.min(1, sightingCount30d / 5);
  const matter = hasMatter ? 0.25 : 0;
  return Math.min(1, recency * 0.5 + sightings * 0.35 + matter);
}

async function sightingCounts30d(entity: "person" | "vehicle", ids: string[]) {
  if (ids.length === 0) return new Map<string, number>();
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const map = new Map<string, number>();
  if (entity === "person") {
    const rows = await scorpDb.sighting.groupBy({
      by: ["personId"],
      where: { personId: { in: ids }, occurredAt: { gte: since } },
      _count: { _all: true },
    });
    for (const r of rows) {
      if (r.personId) map.set(r.personId, r._count._all);
    }
  } else {
    const rows = await scorpDb.sighting.groupBy({
      by: ["vehicleId"],
      where: { vehicleId: { in: ids }, occurredAt: { gte: since } },
      _count: { _all: true },
    });
    for (const r of rows) {
      if (r.vehicleId) map.set(r.vehicleId, r._count._all);
    }
  }
  return map;
}

async function resolveFocus(input: BuildLedgerGraphInput): Promise<Ref | null> {
  if (input.focusId && input.focusKind) {
    return { kind: input.focusKind, id: input.focusId };
  }
  if (input.matterId) {
    const v = await scorpDb.ledgerVehicle.findFirst({ where: { matterId: input.matterId } });
    if (v) return { kind: "vehicle", id: v.id };
    const p = await scorpDb.ledgerPerson.findFirst({ where: { matterId: input.matterId } });
    if (p) return { kind: "person", id: p.id };
    return { kind: "matter", id: input.matterId };
  }
  if (input.q?.trim()) {
    const q = input.q.trim();
    const person = await scorpDb.ledgerPerson.findFirst({
      where: {
        OR: [
          { displayName: { contains: q, mode: "insensitive" } },
          { aliases: { has: q } },
        ],
      },
    });
    if (person) return { kind: "person", id: person.id };
    const vehicle = await scorpDb.ledgerVehicle.findFirst({
      where: {
        OR: [
          { plateDisplay: { contains: q, mode: "insensitive" } },
          { plateNormalized: { contains: q.replace(/\W/g, "").toUpperCase() } },
        ],
      },
    });
    if (vehicle) return { kind: "vehicle", id: vehicle.id };
  }
  const zachary = await scorpDb.ledgerPerson.findFirst({ where: { isZachary: true } });
  if (zachary) return { kind: "person", id: zachary.id };
  const anyPerson = await scorpDb.ledgerPerson.findFirst({ orderBy: { updatedAt: "desc" } });
  if (anyPerson) return { kind: "person", id: anyPerson.id };
  const anyVehicle = await scorpDb.ledgerVehicle.findFirst({ orderBy: { updatedAt: "desc" } });
  if (anyVehicle) return { kind: "vehicle", id: anyVehicle.id };
  return null;
}

type GraphAcc = {
  nodes: Map<string, LedgerGraphNode>;
  links: Map<string, LedgerGraphLink>;
};

function addLink(acc: GraphAcc, kind: LedgerLinkKind, source: string, target: string, weight = 1) {
  if (acc.nodes.size >= MAX_NODES) return;
  const id = linkId(kind, source, target);
  if (!acc.links.has(id)) {
    acc.links.set(id, { id, kind, source, target, weight });
  }
}

function addNode(acc: GraphAcc, node: LedgerGraphNode) {
  if (acc.nodes.size >= MAX_NODES) return;
  acc.nodes.set(node.id, node);
}

async function ensureMatterNode(acc: GraphAcc, matterId: string) {
  const nid = nodeId("matter", matterId);
  if (acc.nodes.has(nid)) return nid;
  const matter = await scorpDb.matter.findUnique({ where: { id: matterId } });
  if (!matter) return null;
  addNode(acc, {
    id: nid,
    kind: "matter",
    label: `${matter.number} · ${matter.title}`,
    heat: 0.85,
    meta: { href: `/portal/matters/${matter.id}`, matterId: matter.id },
  });
  return nid;
}

async function expandPerson(acc: GraphAcc, personId: string) {
  const person = await scorpDb.ledgerPerson.findUnique({
    where: { id: personId },
    include: {
      vehicles: true,
      groupLinks: { include: { group: true } },
      sightings: { take: 40, orderBy: { occurredAt: "desc" } },
    },
  });
  if (!person) return;
  const counts = await sightingCounts30d("person", [person.id]);
  const pid = nodeId("person", person.id);
  addNode(acc, {
    id: pid,
    kind: "person",
    label: person.displayName,
    heat: heatScore(person.updatedAt, counts.get(person.id) ?? 0, Boolean(person.matterId)),
    meta: { href: `/ledger/persons/${person.id}`, status: person.status, matterId: person.matterId },
  });
  for (const v of person.vehicles) {
    const vid = nodeId("vehicle", v.id);
    addLink(acc, "owns", pid, vid);
  }
  for (const gl of person.groupLinks) {
    const gid = nodeId("group", gl.groupId);
    addLink(acc, "member_of", pid, gid);
  }
  if (person.matterId) {
    const mid = await ensureMatterNode(acc, person.matterId);
    if (mid) addLink(acc, "matter_link", pid, mid);
  }
  for (const s of person.sightings) {
    if (s.vehicleId) addLink(acc, "co_sighting", pid, nodeId("vehicle", s.vehicleId));
    if (s.placeId) addLink(acc, "co_sighting", pid, nodeId("place", s.placeId));
    if (s.relatedPersonId) addLink(acc, "co_sighting", pid, nodeId("person", s.relatedPersonId));
  }
}

async function expandVehicle(acc: GraphAcc, vehicleId: string) {
  const vehicle = await scorpDb.ledgerVehicle.findUnique({
    where: { id: vehicleId },
    include: { sightings: { take: 40, orderBy: { occurredAt: "desc" } } },
  });
  if (!vehicle) return;
  const counts = await sightingCounts30d("vehicle", [vehicle.id]);
  const vid = nodeId("vehicle", vehicle.id);
  addNode(acc, {
    id: vid,
    kind: "vehicle",
    label: vehicle.plateDisplay,
    heat: heatScore(vehicle.updatedAt, counts.get(vehicle.id) ?? 0, Boolean(vehicle.matterId)),
    meta: { href: `/ledger/vehicles/${vehicle.id}`, matterId: vehicle.matterId },
  });
  if (vehicle.ownerId) {
    addLink(acc, "owns", nodeId("person", vehicle.ownerId), vid);
  }
  if (vehicle.matterId) {
    const mid = await ensureMatterNode(acc, vehicle.matterId);
    if (mid) addLink(acc, "matter_link", vid, mid);
  }
  for (const s of vehicle.sightings) {
    if (s.personId) addLink(acc, "co_sighting", nodeId("person", s.personId), vid);
    if (s.placeId) addLink(acc, "co_sighting", vid, nodeId("place", s.placeId));
    if (s.personId && s.relatedPersonId) {
      addLink(acc, "co_sighting", nodeId("person", s.personId), nodeId("person", s.relatedPersonId));
    }
  }
}

async function expandGroup(acc: GraphAcc, groupId: string) {
  const group = await scorpDb.ledgerGroup.findUnique({
    where: { id: groupId },
    include: { members: { take: 80 } },
  });
  if (!group) return;
  const gid = nodeId("group", group.id);
  addNode(acc, {
    id: gid,
    kind: "group",
    label: group.name,
    heat: 0.4,
    meta: {},
  });
  for (const m of group.members) {
    addLink(acc, "member_of", nodeId("person", m.personId), gid);
  }
}

async function expandPlace(acc: GraphAcc, placeId: string) {
  const place = await scorpDb.ledgerPlace.findUnique({ where: { id: placeId } });
  if (!place) return;
  addNode(acc, {
    id: nodeId("place", place.id),
    kind: "place",
    label: place.label,
    heat: 0.35,
    meta: {},
  });
}

async function expandMatter(acc: GraphAcc, matterId: string) {
  await ensureMatterNode(acc, matterId);
  const persons = await scorpDb.ledgerPerson.findMany({ where: { matterId }, take: 20 });
  const vehicles = await scorpDb.ledgerVehicle.findMany({ where: { matterId }, take: 20 });
  const mid = nodeId("matter", matterId);
  for (const p of persons) addLink(acc, "matter_link", nodeId("person", p.id), mid);
  for (const v of vehicles) addLink(acc, "matter_link", nodeId("vehicle", v.id), mid);
}

async function expandRef(acc: GraphAcc, ref: Ref) {
  switch (ref.kind) {
    case "person":
      await expandPerson(acc, ref.id);
      break;
    case "vehicle":
      await expandVehicle(acc, ref.id);
      break;
    case "group":
      await expandGroup(acc, ref.id);
      break;
    case "place":
      await expandPlace(acc, ref.id);
      break;
    case "matter":
      await expandMatter(acc, ref.id);
      break;
  }
}

function neighborRefs(acc: GraphAcc, compositeId: string): Ref[] {
  const out: Ref[] = [];
  for (const link of acc.links.values()) {
    let other: string | null = null;
    if (link.source === compositeId) other = link.target;
    else if (link.target === compositeId) other = link.source;
    if (!other) continue;
    const parsed = parseNodeId(other);
    if (parsed) out.push(parsed);
  }
  return out;
}

async function hydrateMissingEndpoints(acc: GraphAcc) {
  const toLoad = new Set<string>();
  for (const link of acc.links.values()) {
    for (const end of [link.source, link.target]) {
      if (!acc.nodes.has(end)) toLoad.add(end);
    }
  }
  for (const composite of toLoad) {
    if (acc.nodes.size >= MAX_NODES) break;
    const parsed = parseNodeId(composite);
    if (!parsed) continue;
    await expandRef(acc, parsed);
  }
}

async function resolveCameraFocusId(
  input: BuildLedgerGraphInput,
  acc: GraphAcc,
): Promise<string | null> {
  if (input.focusId && input.focusKind) {
    const composite = nodeId(input.focusKind, input.focusId);
    if (acc.nodes.has(composite)) return composite;
    await expandRef(acc, { kind: input.focusKind, id: input.focusId });
    await hydrateMissingEndpoints(acc);
    return acc.nodes.has(composite) ? composite : null;
  }
  const hint = await resolveFocus({
    ...input,
    q: undefined,
    matterId: undefined,
    focusId: undefined,
    focusKind: undefined,
  });
  if (!hint) return null;
  const composite = nodeId(hint.kind, hint.id);
  return acc.nodes.has(composite) ? composite : null;
}

async function buildFullLedgerGraph(input: BuildLedgerGraphInput): Promise<LedgerGraphPayload> {
  const acc: GraphAcc = { nodes: new Map(), links: new Map() };
  const perKind = Math.floor(MAX_NODES / 4);

  const [persons, vehicles, groups, places] = await Promise.all([
    scorpDb.ledgerPerson.findMany({
      take: perKind,
      orderBy: { updatedAt: "desc" },
      select: { id: true },
    }),
    scorpDb.ledgerVehicle.findMany({
      take: perKind,
      orderBy: { updatedAt: "desc" },
      select: { id: true },
    }),
    scorpDb.ledgerGroup.findMany({
      take: perKind,
      orderBy: { createdAt: "desc" },
      select: { id: true },
    }),
    scorpDb.ledgerPlace.findMany({
      take: perKind,
      orderBy: { createdAt: "desc" },
      select: { id: true },
    }),
  ]);

  const refs: Ref[] = [
    ...persons.map((p) => ({ kind: "person" as const, id: p.id })),
    ...vehicles.map((v) => ({ kind: "vehicle" as const, id: v.id })),
    ...groups.map((g) => ({ kind: "group" as const, id: g.id })),
    ...places.map((p) => ({ kind: "place" as const, id: p.id })),
  ];

  let truncated =
    persons.length >= perKind ||
    vehicles.length >= perKind ||
    groups.length >= perKind ||
    places.length >= perKind;

  for (const ref of refs) {
    if (acc.nodes.size >= MAX_NODES) {
      truncated = true;
      break;
    }
    await expandRef(acc, ref);
  }

  await hydrateMissingEndpoints(acc);
  await hydrateMissingEndpoints(acc);

  if (acc.nodes.size >= MAX_NODES) truncated = true;

  const focusId = await resolveCameraFocusId(input, acc);

  return {
    nodes: [...acc.nodes.values()],
    links: [...acc.links.values()],
    truncated,
    focusId,
  };
}

async function buildOrganizationLedgerGraph(input: BuildLedgerGraphInput): Promise<LedgerGraphPayload> {
  const orgId = input.organizationId?.trim();
  if (!orgId) {
    return { nodes: [], links: [], truncated: false, focusId: null };
  }

  const matters = await scorpDb.matter.findMany({
    where: { organizationId: orgId, status: "OPEN" },
    take: 40,
    orderBy: { updatedAt: "desc" },
    select: { id: true },
  });

  const acc: GraphAcc = { nodes: new Map(), links: new Map() };
  for (const m of matters) {
    if (acc.nodes.size >= MAX_NODES) break;
    await expandMatter(acc, m.id);
    await hydrateMissingEndpoints(acc);
  }

  await hydrateMissingEndpoints(acc);
  const truncated = acc.nodes.size >= MAX_NODES || matters.length >= 40;
  const focusId = await resolveCameraFocusId(
    { ...input, organizationId: undefined },
    acc,
  );

  return {
    nodes: [...acc.nodes.values()],
    links: [...acc.links.values()],
    truncated,
    focusId,
  };
}

async function buildBfsLedgerGraph(input: BuildLedgerGraphInput): Promise<LedgerGraphPayload> {
  const depth = Math.min(3, Math.max(1, input.depth ?? 2));
  const focus = await resolveFocus(input);
  const acc: GraphAcc = { nodes: new Map(), links: new Map() };

  if (!focus) {
    return { nodes: [], links: [], truncated: false, focusId: null };
  }

  const queue: { ref: Ref; d: number }[] = [{ ref: focus, d: 0 }];
  const visited = new Set<string>();

  while (queue.length > 0 && acc.nodes.size < MAX_NODES) {
    const { ref, d } = queue.shift()!;
    const composite = nodeId(ref.kind, ref.id);
    if (visited.has(composite)) continue;
    visited.add(composite);
    await expandRef(acc, ref);
    await hydrateMissingEndpoints(acc);

    if (d < depth) {
      const neighbors = neighborRefs(acc, composite);
      for (const n of neighbors) {
        const key = nodeId(n.kind, n.id);
        if (!visited.has(key)) queue.push({ ref: n, d: d + 1 });
      }
    }
  }

  await hydrateMissingEndpoints(acc);
  await hydrateMissingEndpoints(acc);

  const truncated = acc.nodes.size >= MAX_NODES || queue.length > 0;

  return {
    nodes: [...acc.nodes.values()],
    links: [...acc.links.values()],
    truncated,
    focusId: nodeId(focus.kind, focus.id),
  };
}

export async function buildLedgerGraph(input: BuildLedgerGraphInput): Promise<LedgerGraphPayload> {
  if (input.organizationId?.trim()) return buildOrganizationLedgerGraph(input);
  const useBfs = Boolean(input.matterId?.trim() || input.q?.trim());
  if (useBfs) return buildBfsLedgerGraph(input);
  return buildFullLedgerGraph(input);
}