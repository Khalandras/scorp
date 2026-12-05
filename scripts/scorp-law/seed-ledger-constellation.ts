/**
 * Jeu de démo Constellation Grand Livre (idempotent, IDs fixes).
 * Usage : cd apps/web-scorp && npx tsx --env-file=.env ../../scripts/scorp-law/seed-ledger-constellation.ts
 * Option : --refresh-only (supprime les sightings seed puis réinsère)
 */
import { scorpDb } from "../../packages/db-scorp/src/index.ts";

const SEED_SIGHTING_IDS = [
  "ledger-seed-sighting-docks",
  "ledger-seed-sighting-sultan",
  "ledger-seed-sighting-driver",
  "ledger-seed-sighting-mercer-informant",
  "ledger-seed-sighting-warren",
] as const;

const SEED_MARK = "[seed]";

function daysAgo(n: number) {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000);
}

async function purgeSeedSightings() {
  await scorpDb.sighting.deleteMany({
    where: {
      OR: [
        { id: { in: [...SEED_SIGHTING_IDS] } },
        { freeText: { startsWith: SEED_MARK } },
      ],
    },
  });
}

export async function runSeedLedgerConstellation(refreshOnly = false) {
  if (refreshOnly) {
    await purgeSeedSightings();
  }

  const demoMatter = await scorpDb.matter.findFirst({
    where: { title: "Démo dossier pénal v2" },
  });

  const zachary = await scorpDb.ledgerPerson.upsert({
    where: { id: "zachary-seed-placeholder" },
    create: {
      id: "zachary-seed-placeholder",
      displayName: "Zachary Sinclair",
      isZachary: true,
      status: "UNKNOWN",
      notes: "Dernière trace non confirmée. Registre fondé en son nom.",
      aliases: ["Z. Sinclair"],
      updatedAt: daysAgo(3),
    },
    update: { updatedAt: daysAgo(3) },
  });

  const lazarus = await scorpDb.ledgerPerson.upsert({
    where: { id: "ledger-seed-lazarus" },
    create: {
      id: "ledger-seed-lazarus",
      displayName: "Lazarus Sinclair",
      status: "ACTIVE",
      aliases: ["L. Sinclair"],
      notes: "Lignée · fil retrait.",
      updatedAt: daysAgo(5),
    },
    update: { updatedAt: daysAgo(5) },
  });

  const mercer = await scorpDb.ledgerPerson.upsert({
    where: { id: "ledger-seed-ally" },
    create: {
      id: "ledger-seed-ally",
      displayName: "L. Mercer",
      status: "ACTIVE",
      aliases: ["Mercer"],
      notes: "Contact récurrent sur les traces Zachary.",
      updatedAt: daysAgo(7),
    },
    update: { updatedAt: daysAgo(7) },
  });

  const informant = await scorpDb.ledgerPerson.upsert({
    where: { id: "ledger-seed-informant" },
    create: {
      id: "ledger-seed-informant",
      displayName: "K. Vance",
      status: "ACTIVE",
      aliases: ["Vance"],
      notes: "Source non rattachée à un collectif.",
      updatedAt: daysAgo(10),
    },
    update: { updatedAt: daysAgo(10) },
  });

  const driver = await scorpDb.ledgerPerson.upsert({
    where: { id: "ledger-seed-driver" },
    create: {
      id: "ledger-seed-driver",
      displayName: "R. Daley",
      status: "UNKNOWN",
      aliases: ["Daley"],
      notes: "Conducteur relevé sans réseau connu.",
      updatedAt: daysAgo(12),
    },
    update: { updatedAt: daysAgo(12) },
  });

  const circle = await scorpDb.ledgerGroup.upsert({
    where: { id: "ledger-seed-circle" },
    create: {
      id: "ledger-seed-circle",
      name: "Cercle du registre",
      kind: "réseau",
      notes: "Cellule de veille interne.",
    },
    update: {},
  });

  const sinclairCell = await scorpDb.ledgerGroup.upsert({
    where: { id: "ledger-seed-sinclair" },
    create: {
      id: "ledger-seed-sinclair",
      name: "Lignée Sinclair",
      kind: "famille",
      notes: "Jumeaux · registre interne.",
    },
    update: {},
  });

  const watch = await scorpDb.ledgerGroup.upsert({
    where: { id: "ledger-seed-watch" },
    create: {
      id: "ledger-seed-watch",
      name: "Veille sud",
      kind: "cellule",
      notes: "Un seul membre actif.",
    },
    update: {},
  });

  const linkMembers = [
    { personId: zachary.id, groupId: circle.id },
    { personId: mercer.id, groupId: circle.id },
    { personId: zachary.id, groupId: sinclairCell.id },
    { personId: lazarus.id, groupId: sinclairCell.id },
    { personId: informant.id, groupId: watch.id },
  ];
  for (const row of linkMembers) {
    await scorpDb.personGroupLink.upsert({
      where: { personId_groupId: { personId: row.personId, groupId: row.groupId } },
      create: row,
      update: {},
    });
  }

  const vehicleA = await scorpDb.ledgerVehicle.upsert({
    where: { plateNormalized: "82ABC123" },
    create: {
      plateNormalized: "82ABC123",
      plateDisplay: "82ABC123",
      model: "Oracle",
      color: "Noir",
      ownerId: zachary.id,
      matterId: demoMatter?.id ?? null,
      notes: "Relevé parking Maze Bank.",
      updatedAt: daysAgo(4),
    },
    update: {
      ownerId: zachary.id,
      matterId: demoMatter?.id ?? null,
      updatedAt: daysAgo(4),
    },
  });

  const vehicleB = await scorpDb.ledgerVehicle.upsert({
    where: { plateNormalized: "44LS9021" },
    create: {
      plateNormalized: "44LS9021",
      plateDisplay: "44 LS 9021",
      model: "Sultan",
      color: "Bleu",
      ownerId: mercer.id,
      updatedAt: daysAgo(6),
    },
    update: { ownerId: mercer.id, updatedAt: daysAgo(6) },
  });

  const vehicleOrphan = await scorpDb.ledgerVehicle.upsert({
    where: { plateNormalized: "LEDGER01" },
    create: {
      plateNormalized: "LEDGER01",
      plateDisplay: "LEDGER 01",
      model: "Inconnu",
      color: "Gris",
      ownerId: null,
      notes: "Plaque sans propriétaire au registre.",
      updatedAt: daysAgo(14),
    },
    update: { ownerId: null, updatedAt: daysAgo(14) },
  });

  const vehicleLazarus = await scorpDb.ledgerVehicle.upsert({
    where: { plateNormalized: "7SNLR01" },
    create: {
      plateNormalized: "7SNLR01",
      plateDisplay: "7 SNLR 01",
      model: "Windsor",
      color: "Bordeaux",
      ownerId: lazarus.id,
      updatedAt: daysAgo(8),
    },
    update: { ownerId: lazarus.id, updatedAt: daysAgo(8) },
  });

  const docks = await scorpDb.ledgerPlace.upsert({
    where: { id: "ledger-seed-docks" },
    create: {
      id: "ledger-seed-docks",
      label: "Quais sud",
      notes: "Zone de passage nocturne.",
    },
    update: {},
  });

  const mazeBank = await scorpDb.ledgerPlace.upsert({
    where: { id: "ledger-seed-mazebank" },
    create: {
      id: "ledger-seed-mazebank",
      label: "Parking Maze Bank",
      notes: "Passage cabinet.",
    },
    update: {},
  });

  const warrenEcho = await scorpDb.ledgerPlace.upsert({
    where: { id: "ledger-seed-warren-echo" },
    create: {
      id: "ledger-seed-warren-echo",
      label: "Écho Warren",
      notes: "Référence lignée hors carte.",
    },
    update: {},
  });

  const sightings = [
    {
      id: "ledger-seed-sighting-docks",
      freeText: `${SEED_MARK} Même soirée : plaque 82ABC123 et Mercer repérés aux quais.`,
      occurredAt: daysAgo(5),
      personId: mercer.id,
      relatedPersonId: null as string | null,
      vehicleId: vehicleA.id,
      placeId: docks.id,
    },
    {
      id: "ledger-seed-sighting-sultan",
      freeText: `${SEED_MARK} Sultan 44LS9021 stationné près des quais, veilleur inconnu.`,
      occurredAt: daysAgo(6),
      personId: null,
      relatedPersonId: null,
      vehicleId: vehicleB.id,
      placeId: docks.id,
    },
    {
      id: "ledger-seed-sighting-driver",
      freeText: `${SEED_MARK} LEDGER 01 laissé au parking Maze Bank, aucun conducteur sur place.`,
      occurredAt: daysAgo(9),
      personId: driver.id,
      relatedPersonId: null,
      vehicleId: vehicleOrphan.id,
      placeId: mazeBank.id,
    },
    {
      id: "ledger-seed-sighting-mercer-informant",
      freeText: `${SEED_MARK} Mercer et Vance échangent dix minutes, hors caméra.`,
      occurredAt: daysAgo(7),
      personId: mercer.id,
      relatedPersonId: informant.id,
      vehicleId: null,
      placeId: mazeBank.id,
    },
    {
      id: "ledger-seed-sighting-warren",
      freeText: `${SEED_MARK} Warren · même filière : les jumeaux repérés le même créneau.`,
      occurredAt: daysAgo(11),
      personId: zachary.id,
      relatedPersonId: lazarus.id,
      vehicleId: vehicleLazarus.id,
      placeId: warrenEcho.id,
    },
  ];

  for (const s of sightings) {
    await scorpDb.sighting.upsert({
      where: { id: s.id },
      create: s,
      update: {
        freeText: s.freeText,
        occurredAt: s.occurredAt,
        personId: s.personId,
        relatedPersonId: s.relatedPersonId,
        vehicleId: s.vehicleId,
        placeId: s.placeId,
      },
    });
  }

  return {
    persons: 5,
    groups: 3,
    vehicles: 4,
    places: 3,
    sightings: sightings.length,
    matterLinked: Boolean(demoMatter),
  };
}

async function main() {
  const refreshOnly = process.argv.includes("--refresh-only");
  const stats = await runSeedLedgerConstellation(refreshOnly);
  console.log(
    `Constellation seed OK · personnes=${stats.persons} groupes=${stats.groups} véhicules=${stats.vehicles} lieux=${stats.places} sightings=${stats.sightings} dossierDémo=${stats.matterLinked}`,
  );
}

const isCli = process.argv[1]?.includes("seed-ledger-constellation");
if (isCli) {
  main()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(() => scorpDb.$disconnect());
}