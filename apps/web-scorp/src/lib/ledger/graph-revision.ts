import { scorpDb } from "@khalandras/db-scorp";

/** Empreinte légère du registre : même valeur si rien n'a changé côté données. */
export async function getLedgerGraphRevision(): Promise<string> {
  const [
    edges,
    persons,
    vehicles,
    groups,
    places,
    sightings,
    profiles,
  ] = await Promise.all([
    scorpDb.ledgerEdge.aggregate({ _count: true, _max: { updatedAt: true } }),
    scorpDb.ledgerPerson.aggregate({ _count: true, _max: { updatedAt: true } }),
    scorpDb.ledgerVehicle.aggregate({ _count: true, _max: { updatedAt: true } }),
    scorpDb.ledgerGroup.aggregate({ _count: true, _max: { createdAt: true } }),
    scorpDb.ledgerPlace.aggregate({ _count: true, _max: { createdAt: true } }),
    scorpDb.sighting.aggregate({ _count: true, _max: { occurredAt: true } }),
    scorpDb.ledgerNodeProfile.aggregate({ _count: true, _max: { updatedAt: true } }),
  ]);

  const part = (count: number, max: Date | null | undefined) => `${count}:${max?.getTime() ?? 0}`;

  return [
    part(edges._count, edges._max.updatedAt),
    part(persons._count, persons._max.updatedAt),
    part(vehicles._count, vehicles._max.updatedAt),
    part(groups._count, groups._max.createdAt),
    part(places._count, places._max.createdAt),
    part(sightings._count, sightings._max.occurredAt),
    part(profiles._count, profiles._max.updatedAt),
  ].join("|");
}