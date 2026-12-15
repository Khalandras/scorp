/**
 * Injection canon Grand Livre (décembre 2026) · idempotent via backfillKey / upsert.
 * Usage: cd apps/web-scorp && npx tsx --env-file=.env ../../scripts/scorp-law/inject-ledger-canon-2026-12.ts
 */
import { readFileSync } from "node:fs";
import type { LedgerCertainty, LedgerEdgeCategory } from "../../apps/web-scorp/src/lib/ledger/ledger-edge-types.ts";
import { upsertLedgerEdge } from "../../apps/web-scorp/src/lib/ledger/ledger-edge-upsert.ts";
import { scorpDb } from "../../packages/db-scorp/src/index.ts";

const SRC_BOARD = "[src:board-relations-2026-12]";
const SRC_PACIFIC_16 = "[src:PoliceReport:cmxmdv7800001hou9e9x9n6uv]";
const SRC_HARVEST = "[src:harvest-portail-2026-12-15]";

type PersonDraft = {
  displayName: string;
  aliases?: string[];
  notes?: string;
  matterId?: string;
  clientRecordId?: string;
};

function normName(s: string) {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

async function findPersonByName(displayName: string) {
  const n = normName(displayName);
  const rows = await scorpDb.ledgerPerson.findMany({
    where: {
      OR: [
        { displayName: { equals: displayName, mode: "insensitive" } },
        { aliases: { has: displayName } },
      ],
    },
    take: 20,
  });
  return rows.find((r) => normName(r.displayName) === n) ?? rows[0] ?? null;
}

async function ensurePerson(draft: PersonDraft) {
  const existing = await findPersonByName(draft.displayName);
  if (existing) {
    const aliases = [...new Set([...existing.aliases, ...(draft.aliases ?? [])])];
    return scorpDb.ledgerPerson.update({
      where: { id: existing.id },
      data: {
        aliases,
        notes: draft.notes ? [existing.notes, draft.notes].filter(Boolean).join("\n") : existing.notes,
        matterId: draft.matterId ?? existing.matterId,
      },
    });
  }
  return scorpDb.ledgerPerson.create({
    data: {
      displayName: draft.displayName,
      aliases: draft.aliases ?? [],
      notes: draft.notes ?? null,
      matterId: draft.matterId ?? null,
    },
  });
}

async function ensureGroup(id: string, name: string, notes?: string) {
  return scorpDb.ledgerGroup.upsert({
    where: { id },
    create: { id, name, kind: "institution", notes: notes ?? null },
    update: { name, notes: notes ?? null },
  });
}

async function ensurePlace(id: string, label: string, notes?: string) {
  return scorpDb.ledgerPlace.upsert({
    where: { id },
    create: { id, label, notes: notes ?? null },
    update: { label, notes: notes ?? null },
  });
}

async function ensureVehicle(
  plateNormalized: string,
  plateDisplay: string,
  opts?: { model?: string; color?: string; ownerId?: string; notes?: string },
) {
  return scorpDb.ledgerVehicle.upsert({
    where: { plateNormalized },
    create: {
      plateNormalized,
      plateDisplay,
      model: opts?.model ?? null,
      color: opts?.color ?? null,
      ownerId: opts?.ownerId ?? null,
      notes: opts?.notes ?? null,
    },
    update: {
      plateDisplay,
      model: opts?.model ?? null,
      color: opts?.color ?? null,
      ownerId: opts?.ownerId ?? undefined,
      notes: opts?.notes ?? null,
    },
  });
}

async function ensureMembership(personId: string, groupId: string) {
  await scorpDb.personGroupLink.upsert({
    where: { personId_groupId: { personId, groupId } },
    create: { personId, groupId },
    update: {},
  });
  await upsertLedgerEdge({
    fromKind: "person",
    fromId: personId,
    toKind: "group",
    toId: groupId,
    category: "MEMBERSHIP",
    backfillKey: `canon:member:${personId}:${groupId}`,
    observation: { note: `${SRC_BOARD} ${SRC_HARVEST}` },
  });
}

async function linkPersonPlace(
  personId: string,
  placeId: string,
  label: string,
  certainty: LedgerCertainty,
  backfillKey: string,
  src: string,
) {
  await upsertLedgerEdge({
    fromKind: "person",
    fromId: personId,
    toKind: "place",
    toId: placeId,
    category: "LOCATION",
    label,
    certainty,
    backfillKey,
    observation: { note: src },
  });
}

async function linkPersonPerson(
  aId: string,
  bId: string,
  category: LedgerEdgeCategory,
  label: string,
  certainty: LedgerCertainty,
  backfillKey: string,
  src: string,
) {
  await upsertLedgerEdge({
    fromKind: "person",
    fromId: aId,
    toKind: "person",
    toId: bId,
    category,
    label,
    certainty,
    backfillKey,
    observation: { note: src },
  });
}

async function ensureClientProfileLink(personId: string, clientRecordId: string) {
  const nodeKey = `person:${personId}`;
  await scorpDb.ledgerNodeProfile.upsert({
    where: { nodeKey },
    create: { nodeKey, linkedClientRecordId: clientRecordId },
    update: { linkedClientRecordId: clientRecordId },
  });
}

/** Clients portail → personnes uniquement (pas de nœuds affaire sur la carte). */
async function ingestHarvestMatters() {
  const harvestPath =
    "/root/.local/state/cursor/agent-stores/cursor_agent_stores/u375692112/files/grand-livre/harvest-portail-2026-12-15.json";
  const harvest = JSON.parse(readFileSync(harvestPath, "utf8")) as {
    matters: Array<{
      id: string;
      title: string;
      status: string;
      openedAt: string;
      client?: { id: string; displayName: string; aliases?: string[] };
    }>;
  };

  const byClient = new Map<string, typeof harvest.matters>();
  for (const m of harvest.matters) {
    if (/démo|demo/i.test(m.title) || !m.client) continue;
    const key = normName(m.client.displayName);
    const list = byClient.get(key) ?? [];
    list.push(m);
    byClient.set(key, list);
  }

  const personByNorm = new Map<string, string>();

  for (const [key, matters] of byClient) {
    const client = matters[0]?.client;
    if (!client) continue;
    const person = await ensurePerson({
      displayName: client.displayName,
      aliases: client.aliases,
      notes: `${SRC_HARVEST} · client cabinet (sans lien affaire sur la carte)`,
    });
    personByNorm.set(key, person.id);
    await ensureClientProfileLink(person.id, client.id);
  }

  return personByNorm;
}

export async function runInjectLedgerCanon() {
  const stats = {
    groups: 0,
    persons: 0,
    memberships: 0,
    edges: 0,
    places: 0,
    vehicles: 0,
    sightings: 0,
  };

  const lspd = await ensureGroup(
    "ledger-grp-lspd",
    "LSPD",
    "Los Santos Police Department",
  );
  const lsmd = await ensureGroup("ledger-grp-lsmd", "LSMD", "Los Santos Medical Department");
  const bsaa = await ensureGroup("ledger-grp-bsaa", "BSAA", "Bureau fédéral San Andreas");
  stats.groups = 3;

  await ensurePlace(
    "ledger-place-pacific-bank",
    "Pacific Bank",
    "Braquage 01/12/2026 · otages LSPD",
  );
  await ensurePlace("ledger-place-parking-rouge-atm", "Parking rouge · ATM", "Épisode 15/12/2026");
  await ensurePlace("ledger-place-freeway-est", "Freeway EST", null);
  await ensurePlace("ledger-place-casse-auto", "Casse automobile", "Fusillade 26/11/2026");
  stats.places = 4;

  await scorpDb.ledgerPerson.updateMany({
    where: { isZachary: true, id: { not: "ledger-canon-zachary-sinclair" } },
    data: { isZachary: false },
  });
  await scorpDb.ledgerPerson.upsert({
    where: { id: "ledger-canon-zachary-sinclair" },
    create: {
      id: "ledger-canon-zachary-sinclair",
      displayName: "Zachary Sinclair",
      isZachary: true,
      status: "UNKNOWN",
      aliases: ["Z. Sinclair"],
      notes:
        "Cartographe du registre · fondateur · dernière trace non confirmée. [src:registre-lore]",
    },
    update: {
      displayName: "Zachary Sinclair",
      isZachary: true,
      status: "UNKNOWN",
      aliases: ["Z. Sinclair"],
    },
  });
  stats.persons += 1;

  const p = async (draft: PersonDraft) => {
    const row = await ensurePerson(draft);
    stats.persons += 1;
    return row;
  };

  const emilio = await p({
    displayName: "Emilio Castillo",
    aliases: ["#08", "matricule 08"],
    notes: `${SRC_BOARD} · LSPD`,
  });
  const adrien = await p({
    displayName: "Adrien Castillo",
    aliases: ["Adrian Castillo"],
    notes: `${SRC_BOARD} · frère Emilio/Bella`,
  });
  const bella = await p({
    displayName: "Bella Castillo",
    aliases: [],
    notes: `${SRC_BOARD} · LSMD`,
  });
  const andre = await p({
    displayName: "André Keaton",
    aliases: ["#98", "Andre Keaton"],
    notes: `${SRC_BOARD} · LSPD`,
  });
  const blair = await p({
    displayName: "Blair Baker",
    aliases: [],
    notes: `${SRC_BOARD} · LSMD`,
  });
  const mia = await p({
    displayName: "Mia Clarke",
    aliases: ["MJ Bloom"],
    notes: `${SRC_BOARD} · ex Emilio (décédée)`,
  });
  const ryan = await p({ displayName: "Ryan O'Connor", notes: SRC_BOARD });
  const livan = await p({
    displayName: "Livan Rivera-Knox",
    aliases: ["Livan Rivera Knox", "#10"],
    notes: `${SRC_BOARD} · LSPD`,
  });
  const tatsu = await p({
    displayName: "Tatsuhikonosuke Teshigawara",
    aliases: ["Tatsuhidenosuke", "#40", "matricule 40"],
    notes: `${SRC_BOARD} · LSPD`,
  });
  const blue = await p({
    displayName: "Blue Berry",
    aliases: ["#38", "matricule 38"],
    notes: `${SRC_BOARD} · LSPD`,
  });
  const ethan = await p({
    displayName: "Ethan Miller",
    aliases: ["#24", "matricule 24"],
    notes: `${SRC_BOARD} · LSPD`,
  });
  const hayden = await p({
    displayName: "Hayden Rose",
    aliases: ["#93"],
    notes: `${SRC_BOARD} · LSPD`,
  });
  const yuna = await p({
    displayName: "Yuna Joo",
    aliases: [],
    notes: `${SRC_BOARD} · Lieutenant Gouverneur`,
  });
  const rosal = await p({
    displayName: "Rosalyne Salvatore",
    notes: SRC_BOARD,
  });
  const aziel = await p({
    displayName: "Aziel Maddox",
    aliases: ["#77"],
    notes: `${SRC_PACIFIC_16} · LSPD`,
  });

  const pacificVictims = [
    "Ashley Baker",
    "Jack HARLAN",
    "Jade VOSS",
    "Hugo Recaro",
    "John Wells",
    "Marcus Reyes",
    "Caleb Jefferson",
    "John Freeks",
    "Kenzo Morrow",
    "Catalina Valentina Cruz",
    "Marcus Mccall",
    "Paprika Blanca",
    "Vance Winchester",
  ];

  const victimPeople: Record<string, { id: string }> = {};
  for (const name of pacificVictims) {
    victimPeople[normName(name)] = await p({
      displayName: name,
      notes: `${SRC_PACIFIC_16} · victime déclarée Pacific`,
    });
  }
  victimPeople[normName("Livan Rivera-Knox")] = livan;
  victimPeople[normName("Adrian Castillo")] = adrien;
  victimPeople[normName("Aziel Maddox")] = aziel;

  const lspdIds = [emilio, adrien, andre, blue, tatsu, ethan, hayden, livan, aziel].map(
    (x) => x.id,
  );
  for (const id of lspdIds) {
    await ensureMembership(id, lspd.id);
    stats.memberships += 1;
  }
  await ensureMembership(bella.id, lsmd.id);
  await ensureMembership(blair.id, lsmd.id);
  stats.memberships += 2;

  const social: Array<{
    a: string;
    b: string;
    cat: LedgerEdgeCategory;
    label: string;
    cert: LedgerCertainty;
    key: string;
  }> = [
    { a: emilio.id, b: adrien.id, cat: "FAMILY", label: "frère", cert: "CONFIRMED", key: "castillo-emilio-adrien" },
    { a: emilio.id, b: bella.id, cat: "FAMILY", label: "frère et sœur", cert: "CONFIRMED", key: "castillo-emilio-bella" },
    { a: adrien.id, b: bella.id, cat: "FAMILY", label: "frère et sœur", cert: "CONFIRMED", key: "castillo-adrien-bella" },
    { a: bella.id, b: andre.id, cat: "ROMANTIC", label: "en couple", cert: "CONFIRMED", key: "bella-andre" },
    { a: emilio.id, b: blair.id, cat: "ROMANTIC", label: "en couple ?", cert: "RUMOR", key: "emilio-blair" },
    { a: emilio.id, b: mia.id, cat: "ROMANTIC", label: "ex décédée", cert: "CONFIRMED", key: "emilio-mia" },
    { b: bella.id, a: ryan.id, cat: "ROMANTIC", label: "ex copain", cert: "CONFIRMED", key: "bella-ryan" },
    { a: bella.id, b: livan.id, cat: "ROMANTIC", label: "ex plan cul", cert: "CONFIRMED", key: "bella-livan" },
    { a: livan.id, b: tatsu.id, cat: "FRIENDLY", label: "ami", cert: "CONFIRMED", key: "livan-tatsu" },
    { a: livan.id, b: yuna.id, cat: "FAMILY", label: "sœur ?", cert: "RUMOR", key: "livan-yuna" },
    { a: livan.id, b: rosal.id, cat: "FRIENDLY", label: "proche", cert: "CONFIRMED", key: "livan-rosal" },
    { a: tatsu.id, b: blue.id, cat: "FRIENDLY", label: "ami", cert: "CONFIRMED", key: "tatsu-blue" },
    { a: blue.id, b: ethan.id, cat: "FRIENDLY", label: "ami", cert: "CONFIRMED", key: "blue-ethan" },
    { a: ethan.id, b: hayden.id, cat: "FRIENDLY", label: "ami", cert: "CONFIRMED", key: "ethan-hayden" },
    { a: tatsu.id, b: ethan.id, cat: "FRIENDLY", label: "meilleur ami ?", cert: "RUMOR", key: "tatsu-ethan" },
  ];

  for (const s of social) {
    await linkPersonPerson(s.a, s.b, s.cat, s.label, s.cert, `canon:social:${s.key}`, SRC_BOARD);
    stats.edges += 1;
  }

  const pacificPlaceId = "ledger-place-pacific-bank";
  for (const row of Object.values(victimPeople)) {
    await linkPersonPlace(
      row.id,
      pacificPlaceId,
      "victime déclarée · Pacific",
      "CONFIRMED",
      `canon:pacific-victim:${row.id}`,
      SRC_PACIFIC_16,
    );
    stats.edges += 1;
  }

  const noah = await findPersonByName("Noah LINDHOLM");
  const mercer = await findPersonByName("Wade MERCER");
  const flint = await findPersonByName("Jessy FLINT");
  const cosmo = await findPersonByName("Cosmo WINCHESTER");
  const pacificCrew = [noah, mercer, flint, cosmo].filter(Boolean) as { id: string }[];
  for (const member of pacificCrew) {
    await linkPersonPlace(
      member.id,
      pacificPlaceId,
      "co-accusé Pacific 01/12",
      "CONFIRMED",
      `canon:pacific-crew:${member.id}`,
      SRC_HARVEST,
    );
    stats.edges += 1;
  }
  for (let i = 0; i < pacificCrew.length; i++) {
    for (let j = i + 1; j < pacificCrew.length; j++) {
      await linkPersonPerson(
        pacificCrew[i].id,
        pacificCrew[j].id,
        "OBSERVATION",
        "co-accusé Pacific 01/12",
        "CONFIRMED",
        `canon:pacific-pair:${pacificCrew[i].id}:${pacificCrew[j].id}`,
        SRC_HARVEST,
      );
      stats.edges += 1;
    }
  }

  const atmPlace = "ledger-place-parking-rouge-atm";
  const lopez = await findPersonByName("Ernestio LOPEZ");
  const dudley = await findPersonByName("Percy DUDLEY");
  const jade = await findPersonByName("Jade VOSS");
  for (const who of [lopez, dudley, jade].filter(Boolean) as { id: string }[]) {
    await linkPersonPlace(
      who.id,
      atmPlace,
      "co-présence ATM 15/12",
      "CONFIRMED",
      `canon:atm:${who.id}`,
      SRC_HARVEST,
    );
    stats.edges += 1;
  }

  const jack = await findPersonByName("Jack HARLAN");
  const kaila = await findPersonByName("Kaila Shellmaan");
  if (jack && kaila) {
    await linkPersonPerson(
      jack.id,
      kaila.id,
      "OBSERVATION",
      "co-accusé présumé · fourgon 14/12",
      "RUMOR",
      "canon:brinks:jack-kaila",
      SRC_HARVEST,
    );
    stats.edges += 1;
  }

  const mike = await findPersonByName("Mike JOHNSON");
  const alexis = await findPersonByName("Alexis JOHNSON");
  if (mike && alexis) {
    await linkPersonPerson(
      mike.id,
      alexis.id,
      "FAMILY",
      "frère",
      "CONFIRMED",
      "canon:johnson-freres",
      SRC_HARVEST,
    );
    stats.edges += 1;
  }

  const coby = await findPersonByName("Coby STERLING");
  const sterlingCar = await ensureVehicle("64TNH112", "64 TNH 112", {
    model: "Sultan",
    color: "noir",
    ownerId: coby?.id,
    notes: `${SRC_HARVEST} · DAB 07/12`,
  });
  stats.vehicles = 1;
  await ensureVehicle("SULTANPAC01", "Sultan noir", {
    model: "Sultan",
    color: "noir",
    notes: `${SRC_HARVEST} · Pacific 01/12`,
  });
  stats.vehicles += 1;
  if (coby) {
    await upsertLedgerEdge({
      fromKind: "person",
      fromId: coby.id,
      toKind: "vehicle",
      toId: sterlingCar.id,
      category: "VEHICLE_USE",
      label: "Sultan 64TNH112",
      certainty: "CONFIRMED",
      backfillKey: "canon:sterling-vehicle",
      observation: { note: SRC_HARVEST },
    });
    stats.edges += 1;
  }

  await ingestHarvestMatters();

  const sightingPacific = await scorpDb.sighting.upsert({
    where: { id: "ledger-canon-sighting-pacific-01-12" },
    create: {
      id: "ledger-canon-sighting-pacific-01-12",
      freeText: `${SRC_PACIFIC_16} Otages / victimes nommées LSPD · Pacific Bank 01/12/2026`,
      placeId: pacificPlaceId,
      occurredAt: new Date("2026-12-01T22:45:00Z"),
    },
    update: {
      freeText: `${SRC_PACIFIC_16} Otages / victimes nommées LSPD · Pacific Bank 01/12/2026`,
      placeId: pacificPlaceId,
    },
  });
  const sightingAtm = await scorpDb.sighting.upsert({
    where: { id: "ledger-canon-sighting-atm-15-12" },
    create: {
      id: "ledger-canon-sighting-atm-15-12",
      freeText: `${SRC_HARVEST} Lopez, Dudley, Jade · parking rouge ATM 15/12`,
      placeId: atmPlace,
      personId: lopez?.id ?? null,
      relatedPersonId: dudley?.id ?? null,
      occurredAt: new Date("2026-12-15T00:15:00Z"),
    },
    update: {
      freeText: `${SRC_HARVEST} Lopez, Dudley, Jade · parking rouge ATM 15/12`,
      placeId: atmPlace,
      personId: lopez?.id ?? null,
      relatedPersonId: dudley?.id ?? null,
    },
  });
  stats.sightings = 2;
  void sightingPacific;
  void sightingAtm;

  return stats;
}

async function main() {
  const stats = await runInjectLedgerCanon();
  console.log(
    `Injection Grand Livre OK · groupes=${stats.groups} personnes~=${stats.persons} memberships~=${stats.memberships} arêtes~=${stats.edges} lieux=${stats.places} véhicules=${stats.vehicles} sightings=${stats.sightings}`,
  );
}

const isCli = process.argv[1]?.includes("inject-ledger-canon");
if (isCli) {
  main()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(() => scorpDb.$disconnect());
}