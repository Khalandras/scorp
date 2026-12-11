import { upsertLedgerEdge } from "@/lib/ledger/ledger-edge-upsert";
import { scorpDb } from "@khalandras/db-scorp";

export const LEDGER_EDGE_BACKFILL_VERSION = 1;

const BACKFILL_VERSION = LEDGER_EDGE_BACKFILL_VERSION;

/** Clés idempotentes pour le backfill legacy → LedgerEdge */
export const ledgerBackfillKeys = {
  vehicleOwner: (vehicleId: string) => `vehicle-owner:${vehicleId}`,
  groupMember: (personId: string, groupId: string) => `group-member:${personId}:${groupId}`,
  matterPerson: (personId: string) => `matter-person:${personId}`,
  matterVehicle: (vehicleId: string) => `matter-vehicle:${vehicleId}`,
  sighting: (sightingId: string) => `sighting:${sightingId}`,
};

export type BackfillResult = {
  created: number;
  skipped: number;
  version: number;
};

export async function runLedgerEdgeBackfill(): Promise<BackfillResult> {
  let created = 0;
  let skipped = 0;

  const meta = await scorpDb.ledgerMeta.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", backfillVersion: 0 },
    update: {},
  });

  if (meta.backfillVersion >= BACKFILL_VERSION) {
    return { created: 0, skipped: 0, version: meta.backfillVersion };
  }

  const vehicles = await scorpDb.ledgerVehicle.findMany({
    where: { ownerId: { not: null } },
    select: { id: true, ownerId: true },
  });
  for (const v of vehicles) {
    if (!v.ownerId) continue;
    const before = await scorpDb.ledgerEdge.count({
      where: { backfillKey: `vehicle-owner:${v.id}` },
    });
    if (before > 0) {
      skipped += 1;
      continue;
    }
    await upsertLedgerEdge({
      fromKind: "person",
      fromId: v.ownerId,
      toKind: "vehicle",
      toId: v.id,
      category: "PROPERTY",
      label: "propriétaire",
      backfillKey: `vehicle-owner:${v.id}`,
    });
    created += 1;
  }

  const groupLinks = await scorpDb.personGroupLink.findMany({
    select: { personId: true, groupId: true },
  });
  for (const gl of groupLinks) {
    const key = `group-member:${gl.personId}:${gl.groupId}`;
    const before = await scorpDb.ledgerEdge.count({ where: { backfillKey: key } });
    if (before > 0) {
      skipped += 1;
      continue;
    }
    await upsertLedgerEdge({
      fromKind: "person",
      fromId: gl.personId,
      toKind: "group",
      toId: gl.groupId,
      category: "MEMBERSHIP",
      backfillKey: key,
    });
    created += 1;
  }

  const persons = await scorpDb.ledgerPerson.findMany({
    where: { matterId: { not: null } },
    select: { id: true, matterId: true },
  });
  for (const p of persons) {
    if (!p.matterId) continue;
    const key = `matter-person:${p.id}`;
    const before = await scorpDb.ledgerEdge.count({ where: { backfillKey: key } });
    if (before > 0) {
      skipped += 1;
      continue;
    }
    await upsertLedgerEdge({
      fromKind: "person",
      fromId: p.id,
      toKind: "matter",
      toId: p.matterId,
      category: "CLIENT_DEFENSE",
      backfillKey: key,
    });
    created += 1;
  }

  const vehiclesMatter = await scorpDb.ledgerVehicle.findMany({
    where: { matterId: { not: null } },
    select: { id: true, matterId: true },
  });
  for (const v of vehiclesMatter) {
    if (!v.matterId) continue;
    const key = `matter-vehicle:${v.id}`;
    const before = await scorpDb.ledgerEdge.count({ where: { backfillKey: key } });
    if (before > 0) {
      skipped += 1;
      continue;
    }
    await upsertLedgerEdge({
      fromKind: "vehicle",
      fromId: v.id,
      toKind: "matter",
      toId: v.matterId,
      category: "CLIENT_DEFENSE",
      backfillKey: key,
    });
    created += 1;
  }

  const sightings = await scorpDb.sighting.findMany({
    orderBy: { occurredAt: "desc" },
    take: 5000,
  });

  for (const s of sightings) {
    const key = `sighting:${s.id}`;
    const before = await scorpDb.ledgerEdge.count({ where: { backfillKey: key } });
    if (before > 0) {
      skipped += 1;
      continue;
    }

    let fromKind: "person" | "vehicle" | "place" = "person";
    let fromId = s.personId ?? s.vehicleId ?? s.placeId;
    if (s.personId) {
      fromKind = "person";
      fromId = s.personId;
    } else if (s.vehicleId) {
      fromKind = "vehicle";
      fromId = s.vehicleId;
    } else if (s.placeId) {
      fromKind = "place";
      fromId = s.placeId;
    }
    if (!fromId) continue;

    if (s.relatedPersonId && s.personId) {
      await upsertLedgerEdge({
        fromKind: "person",
        fromId: s.personId,
        toKind: "person",
        toId: s.relatedPersonId,
        category: "OBSERVATION",
        label: "croisement",
        backfillKey: key,
        observation: {
          note: s.freeText,
          date: s.occurredAt.toISOString(),
        },
      });
      created += 1;
      continue;
    }

    let toKind: "person" | "vehicle" | "place" | null = null;
    let toId: string | null = null;
    if (s.vehicleId && fromKind !== "vehicle") {
      toKind = "vehicle";
      toId = s.vehicleId;
    } else if (s.placeId && fromKind !== "place") {
      toKind = "place";
      toId = s.placeId;
    }
    if (!toKind || !toId) continue;

    const category = toKind === "place" ? "LOCATION" : "OBSERVATION";
    await upsertLedgerEdge({
      fromKind,
      fromId,
      toKind,
      toId,
      category,
      backfillKey: key,
      observation: {
        note: s.freeText,
        date: s.occurredAt.toISOString(),
      },
    });
    created += 1;
  }

  await scorpDb.ledgerMeta.update({
    where: { id: "singleton" },
    data: { backfillVersion: BACKFILL_VERSION },
  });

  return { created, skipped, version: BACKFILL_VERSION };
}

export async function ensureLedgerBackfillIfNeeded(): Promise<void> {
  const meta = await scorpDb.ledgerMeta.findUnique({ where: { id: "singleton" } });
  if (meta && meta.backfillVersion >= BACKFILL_VERSION) return;
  await runLedgerEdgeBackfill();
}