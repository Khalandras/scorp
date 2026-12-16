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
    take: 50,
  });
  const exact = rows.find(
    (r) =>
      normName(r.displayName) === n ||
      r.aliases.some((a) => normName(a) === n),
  );
  return exact ?? rows.find((r) => normName(r.displayName) === n) ?? rows[0] ?? null;
}

async function findJackMendoza() {
  return (
    (await findPersonByName("Jack Mendoza")) ??
    (await findPersonByName("Jack HARLAN")) ??
    (await findPersonByName("Jack Harlan"))
  );
}

async function ensurePerson(draft: PersonDraft) {
  let existing = await findPersonByName(draft.displayName);
  if (!existing && draft.aliases?.length) {
    for (const alias of draft.aliases) {
      existing = await findPersonByName(alias);
      if (existing) break;
    }
  }
  if (existing) {
    const aliases = [
      ...new Set([
        ...existing.aliases,
        ...(draft.aliases ?? []),
        ...(normName(existing.displayName) !== normName(draft.displayName)
          ? [existing.displayName]
          : []),
      ]),
    ];
    return scorpDb.ledgerPerson.update({
      where: { id: existing.id },
      data: {
        displayName: draft.displayName,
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

async function ensureGroup(id: string, name: string, notes?: string, kind = "institution") {
  return scorpDb.ledgerGroup.upsert({
    where: { id },
    create: { id, name, kind, notes: notes ?? null },
    update: { name, kind, notes: notes ?? null },
  });
}

const SCORP_TERRITORY_COLOR = "#D4AF37";

async function tagScorpTerritory(nodeKey: string, clientRecordId?: string) {
  await scorpDb.ledgerNodeProfile.upsert({
    where: { nodeKey },
    create: {
      nodeKey,
      territoryEnabled: true,
      territoryColor: SCORP_TERRITORY_COLOR,
      linkedClientRecordId: clientRecordId ?? null,
    },
    update: {
      territoryEnabled: true,
      territoryColor: SCORP_TERRITORY_COLOR,
      linkedClientRecordId: clientRecordId ?? undefined,
    },
  });
}

async function linkPersonGroupEdge(
  personId: string,
  groupId: string,
  category: LedgerEdgeCategory,
  label: string,
  certainty: LedgerCertainty,
  backfillKey: string,
  src: string,
) {
  await upsertLedgerEdge({
    fromKind: "person",
    fromId: personId,
    toKind: "group",
    toId: groupId,
    category,
    label,
    certainty,
    backfillKey,
    observation: { note: src },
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
  fact?: { occurredOn: string; detail?: string },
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
    observation: {
      note: fact?.detail ? `${src} · ${fact.detail}` : src,
      date: fact?.occurredOn,
    },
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
  fact?: { occurredOn: string; detail?: string },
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
    observation: {
      note: fact?.detail ? `${src} · ${fact.detail}` : src,
      date: fact?.occurredOn,
    },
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

  await ensurePlace("ledger-place-pacific-bank", "Pacific Bank", null);
  await ensurePlace("ledger-place-parking-rouge-atm", "Parking rouge (ATM)", null);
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
    "Jack Mendoza",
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
    const isJack = normName(name) === normName("Jack Mendoza");
    victimPeople[normName(name)] = await p({
      displayName: name,
      aliases: isJack ? ["Jack HARLAN", "Jack Harlan"] : undefined,
      notes: `${SRC_PACIFIC_16} · victime déclarée Pacific${isJack ? " · ancien nom Jack Harlan" : ""}`,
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
      "braquage · otage",
      "CONFIRMED",
      `canon:pacific-victim:${row.id}`,
      SRC_PACIFIC_16,
      {
        occurredOn: "2026-12-01",
        detail: "braquage Pacific Bank du 01/12/2026",
      },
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
      "braquage · co-accusé",
      "CONFIRMED",
      `canon:pacific-crew:${member.id}`,
      SRC_HARVEST,
      {
        occurredOn: "2026-12-01",
        detail: "braquage Pacific Bank du 01/12/2026",
      },
    );
    stats.edges += 1;
  }
  for (let i = 0; i < pacificCrew.length; i++) {
    for (let j = i + 1; j < pacificCrew.length; j++) {
      await linkPersonPerson(
        pacificCrew[i].id,
        pacificCrew[j].id,
        "OBSERVATION",
        "braquage · co-accusés",
        "CONFIRMED",
        `canon:pacific-pair:${pacificCrew[i].id}:${pacificCrew[j].id}`,
        SRC_HARVEST,
        { occurredOn: "2026-12-01", detail: "Pacific Bank" },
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
      "braquage DAB",
      "CONFIRMED",
      `canon:atm:${who.id}`,
      SRC_HARVEST,
      { occurredOn: "2026-12-15", detail: "parking rouge (ATM)" },
    );
    stats.edges += 1;
  }

  const jack = await findJackMendoza();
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
      freeText: `${SRC_PACIFIC_16} Braquage du 01/12/2026 · Pacific Bank (lieu) · otages et co-accusés nommés LSPD`,
      placeId: pacificPlaceId,
      occurredAt: new Date("2026-12-01T22:45:00Z"),
    },
    update: {
      freeText: `${SRC_PACIFIC_16} Braquage du 01/12/2026 · Pacific Bank (lieu) · otages et co-accusés nommés LSPD`,
      placeId: pacificPlaceId,
    },
  });
  const sightingAtm = await scorpDb.sighting.upsert({
    where: { id: "ledger-canon-sighting-atm-15-12" },
    create: {
      id: "ledger-canon-sighting-atm-15-12",
      freeText: `${SRC_HARVEST} Braquage DAB du 15/12/2026 · parking rouge (ATM) · Lopez, Dudley, Jade`,
      placeId: atmPlace,
      personId: lopez?.id ?? null,
      relatedPersonId: dudley?.id ?? null,
      occurredAt: new Date("2026-12-15T00:15:00Z"),
    },
    update: {
      freeText: `${SRC_HARVEST} Braquage DAB du 15/12/2026 · parking rouge (ATM) · Lopez, Dudley, Jade`,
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

/** Retire les anciens « groupes épisode » (lieux mal typés en org). */
async function removeLedgerGroupsMislabeledAsPlaces(ids: string[]) {
  for (const groupId of ids) {
    await scorpDb.personGroupLink.deleteMany({ where: { groupId } });
    await scorpDb.ledgerEdge.deleteMany({
      where: {
        OR: [
          { fromKind: "group", fromId: groupId },
          { toKind: "group", toId: groupId },
        ],
      },
    });
    await scorpDb.ledgerGroup.deleteMany({ where: { id: groupId } });
  }
}

/** Personnes éparses, LSPD manquants, lore Lazarus, faits datés sur les lieux. */
export async function runInjectLedgerEnrich() {
  const SRC = "[src:enrich-connections-2026-12]";
  let edges = 0;
  let memberships = 0;

  await removeLedgerGroupsMislabeledAsPlaces([
    "ledger-grp-episode-pacific",
    "ledger-grp-episode-atm",
    "ledger-grp-episode-bijou-09",
  ]);

  const scorp = await ensureGroup("ledger-grp-scorp", "S·CORP.", "Cabinet · mandats");
  const mhd = await ensureGroup("ledger-grp-mhd", "MHD", "Collectif revendiqué Rockford");
  const lspd = await scorpDb.ledgerGroup.findUnique({ where: { id: "ledger-grp-lspd" } });

  await ensurePlace("ledger-place-bijouterie", "Bijouterie", null);
  await ensurePlace("ledger-place-hopital", "Hôpital", null);
  await ensurePlace("ledger-place-paleto", "Paleto", null);
  await ensurePlace("ledger-place-vinewood", "Vinewood", null);

  const lazarus = await ensurePerson({
    displayName: "Lazarus Sinclair",
    aliases: ["L. Sinclair"],
    notes: `${SRC} · conservateur du registre`,
  });
  const zachary = await scorpDb.ledgerPerson.findFirst({ where: { isZachary: true } });
  if (zachary) {
    await linkPersonPerson(
      lazarus.id,
      zachary.id,
      "FAMILY",
      "frère",
      "CONFIRMED",
      "canon:lazarus-zachary",
      SRC,
    );
    edges += 1;
    await ensureMembership(lazarus.id, scorp.id);
    memberships += 1;
    await ensureMembership(zachary.id, scorp.id);
    memberships += 1;
    await linkPersonPerson(
      lazarus.id,
      zachary.id,
      "HIERARCHY",
      "registre fondé",
      "CONFIRMED",
      "canon:zachary-hierarchy-lazarus",
      SRC,
    );
    edges += 1;
  }

  const lspdAgents = [
    { name: "James Torrento", aliases: ["#92", "matricule 92"] },
    { name: "Shawn Frost", aliases: ["#52"] },
    { name: "Pierce", aliases: ["officier Pierce"] },
    { name: "Kane O'Connor", aliases: [] },
    { name: "Ashton Smotherwilf", aliases: ["#53"] },
    { name: "Camilo Garcia", aliases: ["#27"] },
    { name: "Marie Jane Bloom", aliases: [] },
    { name: "Brooklin Calloway", aliases: [] },
    { name: "Jaysen Bennett", aliases: [] },
  ];
  if (lspd) {
    for (const ag of lspdAgents) {
      const row = await ensurePerson({
        displayName: ag.name,
        aliases: ag.aliases,
        notes: `${SRC} · LSPD / RA`,
      });
      await ensureMembership(row.id, lspd.id);
      memberships += 1;
    }
  }

  const pacificPlace = "ledger-place-pacific-bank";
  const bijouPlace = "ledger-place-bijouterie";

  const pacificNames = [
    "Ashley Baker",
    "Jack Mendoza",
    "Jade VOSS",
    "Hugo Recaro",
    "John Wells",
    "Marcus Reyes",
    "Caleb Jefferson",
    "John Freeks",
    "Kenzo Morrow",
    "Catalina Valentina Cruz",
    "Livan Rivera-Knox",
    "Adrien Castillo",
    "Aziel Maddox",
    "Marcus Mccall",
    "Paprika Blanca",
    "Vance Winchester",
    "Noah LINDHOLM",
    "Wade MERCER",
    "Jessy FLINT",
    "Cosmo WINCHESTER",
  ];
  for (const name of pacificNames) {
    const row = await findPersonByName(name);
    if (!row) continue;
    const coAccused = new Set(["Noah LINDHOLM", "Wade MERCER", "Jessy FLINT", "Cosmo WINCHESTER"]);
    const role = coAccused.has(name) ? "braquage · co-accusé" : "braquage · otage";
    await linkPersonPlace(
      row.id,
      pacificPlace,
      role,
      "CONFIRMED",
      `canon:pacific-place:${row.id}`,
      SRC_PACIFIC_16,
      {
        occurredOn: "2026-12-01",
        detail: "braquage Pacific Bank du 01/12/2026",
      },
    );
    edges += 1;
  }

  const atmNames = ["Ernestio LOPEZ", "Percy DUDLEY", "Jade VOSS"];
  const atmIds: string[] = [];
  const atmPlace = "ledger-place-parking-rouge-atm";
  for (const name of atmNames) {
    const row = await findPersonByName(name);
    if (!row) continue;
    atmIds.push(row.id);
    await linkPersonPlace(
      row.id,
      atmPlace,
      "braquage DAB",
      "CONFIRMED",
      `canon:atm-place:${row.id}`,
      SRC_HARVEST,
      { occurredOn: "2026-12-15", detail: "parking rouge (ATM)" },
    );
    edges += 1;
  }
  for (let i = 0; i < atmIds.length; i++) {
    for (let j = i + 1; j < atmIds.length; j++) {
      await linkPersonPerson(
        atmIds[i],
        atmIds[j],
        "OBSERVATION",
        "braquage DAB · co-présents",
        "CONFIRMED",
        `canon:atm-pair:${atmIds[i]}:${atmIds[j]}`,
        SRC_HARVEST,
        { occurredOn: "2026-12-15", detail: "Lopez, Dudley, Jade" },
      );
      edges += 1;
    }
  }

  await scorpDb.sighting.upsert({
    where: { id: "ledger-canon-sighting-bijou-09-12" },
    create: {
      id: "ledger-canon-sighting-bijou-09-12",
      freeText: `${SRC_HARVEST} Braquage du 09/12/2026 · bijouterie (lieu) · interpellations Brady KIRI, Kurt SANTIAN`,
      placeId: bijouPlace,
      occurredAt: new Date("2026-12-09T01:00:00Z"),
    },
    update: {
      freeText: `${SRC_HARVEST} Braquage du 09/12/2026 · bijouterie (lieu) · interpellations Brady KIRI, Kurt SANTIAN`,
      placeId: bijouPlace,
      occurredAt: new Date("2026-12-09T01:00:00Z"),
    },
  });

  const brady = await findPersonByName("Brady KIRI");
  const kurt = await findPersonByName("Kurt SANTIAN");
  if (brady) {
    await ensureMembership(brady.id, mhd.id);
    memberships += 1;
    await linkPersonPlace(
      brady.id,
      bijouPlace,
      "braquage bijouterie",
      "CONFIRMED",
      `canon:bijou:${brady.id}`,
      SRC_HARVEST,
      { occurredOn: "2026-12-09", detail: "braquage du 09/12/2026" },
    );
    edges += 1;
  }
  if (kurt) {
    await linkPersonPlace(
      kurt.id,
      bijouPlace,
      "braquage bijouterie",
      "CONFIRMED",
      `canon:bijou:${kurt.id}`,
      SRC_HARVEST,
      { occurredOn: "2026-12-09", detail: "braquage du 09/12/2026" },
    );
    edges += 1;
  }
  if (brady && kurt) {
    await linkPersonPerson(
      brady.id,
      kurt.id,
      "OBSERVATION",
      "braquage bijouterie · co-interpellés",
      "CONFIRMED",
      "canon:bijou-brady-kurt",
      SRC_HARVEST,
      { occurredOn: "2026-12-09", detail: "bijouterie (lieu)" },
    );
    edges += 1;
  }

  for (const name of ["Aziel Maddox", "James Torrento"]) {
    const row = await findPersonByName(name);
    if (!row) continue;
    await linkPersonPlace(
      row.id,
      bijouPlace,
      "intervention LSPD",
      "CONFIRMED",
      `canon:bijou-lspd:${row.id}`,
      SRC_HARVEST,
      { occurredOn: "2026-12-09", detail: "RA braquage bijouterie" },
    );
    edges += 1;
  }

  const jason = await findPersonByName("Jason SULLY");
  const andre = await findPersonByName("André Keaton");
  if (jason) {
    await linkPersonPlace(
      jason.id,
      "ledger-place-freeway-est",
      "poursuite Freeway",
      "CONFIRMED",
      "canon:sully-freeway",
      SRC_HARVEST,
    );
    edges += 1;
  }
  if (jason && andre) {
    await linkPersonPerson(
      andre.id,
      jason.id,
      "OBSERVATION",
      "interpellation Freeway 13/12",
      "CONFIRMED",
      "canon:sully-keaton",
      SRC_HARVEST,
    );
    edges += 1;
  }

  const coby = await findPersonByName("Coby STERLING");
  if (coby) {
    await linkPersonPlace(
      coby.id,
      "ledger-place-hopital",
      "interception hôpital 12/12",
      "CONFIRMED",
      "canon:sterling-hopital",
      SRC_HARVEST,
    );
    edges += 1;
  }

  const casse = "ledger-place-casse-auto";
  for (const name of ["Jack Mendoza", "Jade VOSS"]) {
    const row = await findPersonByName(name);
    if (!row) continue;
    await linkPersonPlace(
      row.id,
      casse,
      "fusillade casse 26/11",
      "CONFIRMED",
      `canon:casse:${row.id}`,
      SRC_HARVEST,
    );
    edges += 1;
  }

  const paletoNames = ["Mike JOHNSON", "Alexis JOHNSON"];
  for (const name of paletoNames) {
    const row = await findPersonByName(name);
    if (!row) continue;
    await linkPersonPlace(
      row.id,
      "ledger-place-paleto",
      "fusillade 06/12",
      "CONFIRMED",
      `canon:paleto:${row.id}`,
      SRC_HARVEST,
    );
    edges += 1;
  }

  const cabinetOrphans = [
    "Driss FROST",
    "Kamaal TYREEL",
    "Malik CARTER",
    "Mason ROCKWELL",
    "Zachary Sinclair",
  ];
  for (const name of cabinetOrphans) {
    const row = await findPersonByName(name);
    if (!row) continue;
    if (name === "Zachary Sinclair") continue;
    await ensureMembership(row.id, scorp.id);
    memberships += 1;
    if (zachary) {
      await linkPersonPerson(
        row.id,
        zachary.id,
        "HIERARCHY",
        "mandat cabinet",
        "CONFIRMED",
        `canon:scorp-client:${row.id}`,
        SRC_HARVEST,
      );
      edges += 1;
    }
  }

  const kaila = await findPersonByName("Kaila Shellmaan");
  const jack = await findJackMendoza();
  if (kaila) {
    await linkPersonPlace(
      kaila.id,
      "ledger-place-vinewood",
      "course-poursuite Vinewood 20/11",
      "CONFIRMED",
      "canon:kaila-vinewood",
      SRC_HARVEST,
    );
    edges += 1;
  }
  if (kaila && jack) {
    await linkPersonPerson(
      kaila.id,
      jack.id,
      "OBSERVATION",
      "repérés ensemble Vinewood (verre)",
      "CONFIRMED",
      "canon:kaila-harlan-vinewood",
      SRC_HARVEST,
    );
    edges += 1;
  }

  // Livan déjà membre LSPD : pont Pacific ↔ LSPD social
  const livanRow = await findPersonByName("Livan Rivera-Knox");
  const emilioRow = await findPersonByName("Emilio Castillo");
  if (livanRow && emilioRow) {
    await linkPersonPerson(
      livanRow.id,
      emilioRow.id,
      "OBSERVATION",
      "même écosystème LSPD",
      "RUMOR",
      "canon:livan-emilio-bridge",
      SRC,
    );
    edges += 1;
  }

  const frost = await findPersonByName("Shawn Frost");
  const sterling = await findPersonByName("Coby STERLING");
  if (frost && sterling) {
    await linkPersonPerson(
      frost.id,
      sterling.id,
      "OBSERVATION",
      "RA interception Sterling 12/12",
      "CONFIRMED",
      "canon:frost-sterling-ra",
      SRC_HARVEST,
    );
    edges += 1;
  }

  return { edges, memberships };
}

/** Lot 2 · RA harvest, patrouilles LSPD, véhicules d'épisode, maille co-accusés. */
export async function runInjectLedgerEnrichPass2() {
  const SRC = "[src:enrich-pass2-harvest-ra]";
  let edges = 0;
  let memberships = 0;
  const sightings = 0;

  await ensurePlace("ledger-place-rockford", "Rockford", null);
  await ensurePlace("ledger-place-rancho", "Rancho", null);
  await ensurePlace("ledger-place-vespucci-blvd", "Vespucci Blvd", null);
  await ensurePlace("ledger-place-place-des-cubes", "Place des cubes (DAB)", null);
  await ensurePlace("ledger-place-rockford-hills", "Rockford Hills", "Secteur bijouterie");

  const lspd = await scorpDb.ledgerGroup.findUnique({ where: { id: "ledger-grp-lspd" } });
  const scorp = await scorpDb.ledgerGroup.findUnique({ where: { id: "ledger-grp-scorp" } });

  const zack = await ensurePerson({
    displayName: "Zack Tucker",
    aliases: ["stagiaire LSPD"],
    notes: `${SRC} · RA Pacific 01/12 (patrouille Frost)`,
  });
  if (lspd) {
    await ensureMembership(zack.id, lspd.id);
    memberships += 1;
  }

  async function persons(names: string[]) {
    const rows: { id: string; name: string }[] = [];
    for (const name of names) {
      const row = await findPersonByName(name);
      if (row) rows.push({ id: row.id, name });
    }
    return rows;
  }

  async function meshObservation(
    ids: string[],
    label: string,
    key: string,
    occurredOn: string,
    detail: string,
  ) {
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        await linkPersonPerson(
          ids[i],
          ids[j],
          "OBSERVATION",
          label,
          "CONFIRMED",
          `canon:mesh:${key}:${ids[i]}:${ids[j]}`,
          SRC_HARVEST,
          { occurredOn, detail },
        );
        edges += 1;
      }
    }
  }

  const pacificCrew = await persons([
    "Noah LINDHOLM",
    "Wade MERCER",
    "Jessy FLINT",
    "Cosmo WINCHESTER",
  ]);
  await meshObservation(
    pacificCrew.map((x) => x.id),
    "Sultan noir · co-accusés Pacific",
    "pacific-sultan-crew",
    "2026-12-01",
    "braquage Pacific Bank",
  );

  const sultanPacific = await scorpDb.ledgerVehicle.findUnique({
    where: { plateNormalized: "SULTANPAC01" },
  });
  if (sultanPacific) {
    for (const who of pacificCrew) {
      await upsertLedgerEdge({
        fromKind: "person",
        fromId: who.id,
        toKind: "vehicle",
        toId: sultanPacific.id,
        category: "VEHICLE_USE",
        label: "Sultan noir Pacific",
        certainty: "CONFIRMED",
        backfillKey: `canon:pacific-sultan:${who.id}`,
        observation: {
          note: `${SRC_HARVEST} · ${SRC_PACIFIC_16}`,
          date: "2026-12-01",
        },
      });
      edges += 1;
    }
  }

  const flint = await findPersonByName("Jessy FLINT");
  const frost = await findPersonByName("Shawn Frost");
  if (flint) {
    await linkPersonPlace(
      flint.id,
      "ledger-place-rancho",
      "obstruction bétonnière",
      "CONFIRMED",
      "canon:flint-rancho",
      SRC_HARVEST,
      { occurredOn: "2026-12-01", detail: "poursuite Pacific" },
    );
    edges += 1;
  }
  if (flint && frost) {
    await linkPersonPerson(
      frost.id,
      flint.id,
      "OBSERVATION",
      "RA Pacific · patrouille",
      "CONFIRMED",
      "canon:frost-flint-pacific",
      SRC_HARVEST,
      { occurredOn: "2026-12-01", detail: "RAP-2024-0064" },
    );
    edges += 1;
  }
  if (flint && zack) {
    await linkPersonPerson(
      zack.id,
      flint.id,
      "OBSERVATION",
      "RA Pacific · patrouille",
      "CONFIRMED",
      "canon:zack-flint-pacific",
      SRC_HARVEST,
      { occurredOn: "2026-12-01", detail: "stagiaire" },
    );
    edges += 1;
  }

  const cosmo = await findPersonByName("Cosmo WINCHESTER");
  if (cosmo) {
    await linkPersonPlace(
      cosmo.id,
      "ledger-place-vespucci-blvd",
      "interpellation Pacific",
      "CONFIRMED",
      "canon:cosmo-vespucci",
      SRC_HARVEST,
      { occurredOn: "2026-12-01", detail: "Adam-24" },
    );
    edges += 1;
  }

  const noah = await findPersonByName("Noah LINDHOLM");
  const ethan = await findPersonByName("Ethan Miller");
  if (noah) {
    await linkPersonPlace(
      noah.id,
      "ledger-place-rockford",
      "stupéfiants",
      "CONFIRMED",
      "canon:noah-rockford-stup",
      SRC_HARVEST,
      { occurredOn: "2026-12-15", detail: "RAP-2026-0071" },
    );
    edges += 1;
  }
  if (noah && ethan) {
    await linkPersonPerson(
      ethan.id,
      noah.id,
      "OBSERVATION",
      "interpellation Rockford",
      "CONFIRMED",
      "canon:ethan-noah-rockford",
      SRC_HARVEST,
      { occurredOn: "2026-12-15", detail: "RA stup" },
    );
    edges += 1;
  }

  const atmPlace = "ledger-place-parking-rouge-atm";
  const atmCrew = await persons(["Ernestio LOPEZ", "Percy DUDLEY", "Jade VOSS"]);
  await meshObservation(
    atmCrew.map((x) => x.id),
    "braquage DAB · co-présents",
    "atm-crew-v2",
    "2026-12-15",
    "parking rouge",
  );

  const atmAgents = await persons(["Emilio Castillo", "Blue Berry", "Aziel Maddox"]);
  for (const ag of atmAgents) {
    await linkPersonPlace(
      ag.id,
      atmPlace,
      "intervention LSPD",
      "CONFIRMED",
      `canon:atm-lspd:${ag.id}`,
      SRC_HARVEST,
      { occurredOn: "2026-12-15", detail: "RAP-0074 / 0075" },
    );
    edges += 1;
  }
  const emilio = atmAgents.find((a) => a.name.includes("Emilio"));
  for (const sus of atmCrew) {
    if (!emilio) break;
    await linkPersonPerson(
      emilio.id,
      sus.id,
      "OBSERVATION",
      "RA ATM · scène",
      "CONFIRMED",
      `canon:atm-emilio:${sus.id}`,
      SRC_HARVEST,
      { occurredOn: "2026-12-15", detail: "parking rouge" },
    );
    edges += 1;
  }

  const brinks = await persons(["Jack Mendoza", "Kaila Shellmaan", "Jade VOSS"]);
  if (brinks.length >= 2) {
    await meshObservation(
      brinks.map((x) => x.id),
      "fourgon Brinks · co-accusés présumés",
      "brinks-14-12",
      "2026-12-14",
      "épisode fourgon blindé",
    );
  }

  const casse = "ledger-place-casse-auto";
  const cassePatrol = await persons([
    "Emilio Castillo",
    "Blue Berry",
    "Marie Jane Bloom",
    "Brooklin Calloway",
  ]);
  for (const ag of cassePatrol) {
    await linkPersonPlace(
      ag.id,
      casse,
      "patrouille · fusillade",
      "CONFIRMED",
      `canon:casse-patrol:${ag.id}`,
      SRC_HARVEST,
      { occurredOn: "2026-11-26", detail: "RA casse auto" },
    );
    edges += 1;
  }
  for (const name of ["Jack Mendoza", "Jade VOSS", "Vance Winchester"]) {
    const row = await findPersonByName(name);
    if (!row) continue;
    await linkPersonPlace(
      row.id,
      casse,
      "fusillade casse",
      "CONFIRMED",
      `canon:casse:${row.id}:v2`,
      SRC_HARVEST,
      { occurredOn: "2026-11-26", detail: "RA 26/11" },
    );
    edges += 1;
  }

  const mike = await findPersonByName("Mike JOHNSON");
  const alexis = await findPersonByName("Alexis JOHNSON");
  if (mike && alexis) {
    await linkPersonPerson(
      mike.id,
      alexis.id,
      "OBSERVATION",
      "fusillade Paleto · même soir",
      "CONFIRMED",
      "canon:johnson-paleto-event",
      SRC_HARVEST,
      { occurredOn: "2026-12-06", detail: "Paleto" },
    );
    edges += 1;
  }
  const camilo = await findPersonByName("Camilo Garcia");
  if (camilo && mike) {
    await linkPersonPerson(
      camilo.id,
      mike.id,
      "OBSERVATION",
      "RA Paleto · interpellation",
      "CONFIRMED",
      "canon:camilo-mike-paleto",
      SRC_HARVEST,
      { occurredOn: "2026-12-06", detail: "RAP-2024-0060" },
    );
    edges += 1;
  }

  const coby = await findPersonByName("Coby STERLING");
  if (coby) {
    await linkPersonPlace(
      coby.id,
      "ledger-place-place-des-cubes",
      "braquage DAB",
      "CONFIRMED",
      "canon:sterling-cubes-dab",
      SRC_HARVEST,
      { occurredOn: "2026-12-07", detail: "Sultan 64TNH112" },
    );
    edges += 1;
  }

  const brady = await findPersonByName("Brady KIRI");
  const kurt = await findPersonByName("Kurt SANTIAN");
  if (brady) {
    await linkPersonPlace(
      brady.id,
      "ledger-place-rockford-hills",
      "braquage bijouterie MHD",
      "CONFIRMED",
      "canon:brady-rockford-mhd",
      SRC_HARVEST,
      { occurredOn: "2026-12-05", detail: "revendiqué MHD" },
    );
    edges += 1;
  }
  if (brady && kurt) {
    await linkPersonPerson(
      brady.id,
      kurt.id,
      "OBSERVATION",
      "co-interpellation Rockford",
      "CONFIRMED",
      "canon:brady-kurt-rockford-05",
      SRC_HARVEST,
      { occurredOn: "2026-12-05", detail: "Rockford Hills" },
    );
    edges += 1;
  }

  const jason = await findPersonByName("Jason SULLY");
  const ashton = await findPersonByName("Ashton Smotherwilf");
  if (ashton && jason) {
    await linkPersonPerson(
      ashton.id,
      jason.id,
      "OBSERVATION",
      "RA Freeway · poursuite",
      "CONFIRMED",
      "canon:ashton-sully",
      SRC_HARVEST,
      { occurredOn: "2026-12-13", detail: "RAP-2026-0070" },
    );
    edges += 1;
  }

  const kamaal = await findPersonByName("Kamaal TYREEL");
  const jaysen = await findPersonByName("Jaysen Bennett");
  const tatsu = await findPersonByName("Tatsuhikonosuke Teshigawara");
  if (kamaal && jaysen) {
    await linkPersonPerson(
      kamaal.id,
      jaysen.id,
      "OBSERVATION",
      "contrôle · fuite moto",
      "CONFIRMED",
      "canon:tyreel-bennett",
      SRC_HARVEST,
      { occurredOn: "2026-11-29", detail: "RA intervention" },
    );
    edges += 1;
  }
  if (kamaal && emilio?.id) {
    await linkPersonPerson(
      emilio.id,
      kamaal.id,
      "OBSERVATION",
      "patrouille · contrôle",
      "CONFIRMED",
      "canon:emilio-tyreel",
      SRC_HARVEST,
      { occurredOn: "2026-11-29", detail: "RA Tyreel" },
    );
    edges += 1;
  }
  if (kamaal && tatsu) {
    await linkPersonPerson(
      tatsu.id,
      kamaal.id,
      "OBSERVATION",
      "patrouille · contrôle",
      "CONFIRMED",
      "canon:tatsu-tyreel",
      SRC_HARVEST,
      { occurredOn: "2026-11-29", detail: "RA Tyreel" },
    );
    edges += 1;
  }
  if (kamaal && scorp) {
    const zachary = await scorpDb.ledgerPerson.findFirst({ where: { isZachary: true } });
    if (zachary) {
      await ensureMembership(kamaal.id, scorp.id);
      memberships += 1;
      await linkPersonPerson(
        kamaal.id,
        zachary.id,
        "HIERARCHY",
        "mandat cabinet",
        "CONFIRMED",
        "canon:scorp-client:kamaal",
        SRC_HARVEST,
      );
      edges += 1;
    }
  }

  const kaila = await findPersonByName("Kaila Shellmaan");
  const kane = await findPersonByName("Kane O'Connor");
  const livan = await findPersonByName("Livan Rivera-Knox");
  if (kaila && livan) {
    await linkPersonPerson(
      livan.id,
      kaila.id,
      "OBSERVATION",
      "RA Vinewood · course-poursuite",
      "CONFIRMED",
      "canon:livan-kaila-vinewood",
      SRC_HARVEST,
      { occurredOn: "2026-11-20", detail: "RAP-2026-0012" },
    );
    edges += 1;
  }
  if (kaila && kane) {
    await linkPersonPerson(
      kane.id,
      kaila.id,
      "OBSERVATION",
      "RA Vinewood · course-poursuite",
      "CONFIRMED",
      "canon:kane-kaila-vinewood",
      SRC_HARVEST,
      { occurredOn: "2026-11-20", detail: "RAP-2026-0012" },
    );
    edges += 1;
  }

  const pierce = await findPersonByName("Pierce");
  const vance = await findPersonByName("Vance Winchester");
  if (pierce && frost && coby) {
    await linkPersonPerson(
      pierce.id,
      coby.id,
      "OBSERVATION",
      "RA Sterling hôpital",
      "CONFIRMED",
      "canon:pierce-sterling",
      SRC_HARVEST,
      { occurredOn: "2026-12-12", detail: "SWAT" },
    );
    edges += 1;
  }
  if (vance && frost && coby) {
    await linkPersonPerson(
      vance.id,
      coby.id,
      "OBSERVATION",
      "RA Sterling hôpital",
      "CONFIRMED",
      "canon:vance-sterling",
      SRC_HARVEST,
      { occurredOn: "2026-12-12", detail: "SWAT" },
    );
    edges += 1;
  }

  const sightingDefs = [
    {
      id: "ledger-canon-sighting-rockford-noah-15-12",
      place: "ledger-place-rockford",
      text: `${SRC_HARVEST} Stupéfiants du 15/12/2026 · Rockford · Noah LINDHOLM`,
      at: "2026-12-15T00:01:00Z",
      personId: noah?.id,
    },
    {
      id: "ledger-canon-sighting-casse-26-11",
      place: casse,
      text: `${SRC_HARVEST} Fusillade du 26/11/2026 · casse automobile · ~15 individus`,
      at: "2026-11-26T22:33:00Z",
      personId: emilio?.id,
    },
    {
      id: "ledger-canon-sighting-brinks-14-12",
      place: "ledger-place-vinewood",
      text: `${SRC_HARVEST} Fourgon Brinks du 14/12/2026 · co-accusés présumés Harlan / Shellmaan / Voss`,
      at: "2026-12-14T12:00:00Z",
      personId: brinks[0]?.id,
    },
    {
      id: "ledger-canon-sighting-rockford-mhd-05-12",
      place: "ledger-place-rockford-hills",
      text: `${SRC_HARVEST} Braquage bijouterie du 05/12/2026 · Rockford Hills · MHD`,
      at: "2026-12-05T23:00:00Z",
      personId: brady?.id,
    },
    {
      id: "ledger-canon-sighting-freeway-sully-13-12",
      place: "ledger-place-freeway-est",
      text: `${SRC_HARVEST} Poursuite du 13/12/2026 · Freeway EST · Jason SULLY`,
      at: "2026-12-13T01:48:00Z",
      personId: jason?.id,
    },
  ];

  let sightingCount = 0;
  for (const s of sightingDefs) {
    await scorpDb.sighting.upsert({
      where: { id: s.id },
      create: {
        id: s.id,
        freeText: s.text,
        placeId: s.place,
        personId: s.personId ?? null,
        occurredAt: new Date(s.at),
      },
      update: {
        freeText: s.text,
        placeId: s.place,
        personId: s.personId ?? null,
        occurredAt: new Date(s.at),
      },
    });
    sightingCount += 1;
  }

  void sightings;
  return { edges, memberships, sightings: sightingCount };
}

/** Orphelin, Baker, AOD, nuage S·CORP (commis d'office). */
export async function runInjectLedgerEnrichPass3() {
  const SRC = "[src:enrich-pass3-groupes-scorp]";
  let edges = 0;
  let memberships = 0;

  const orphelin = await ensureGroup(
    "ledger-grp-orphelin",
    "Orphelin",
    "Épisodes ATM / Brinks / fourre-tout cabinet",
    "collective",
  );
  const familleBaker = await ensureGroup(
    "ledger-grp-famille-baker",
    "Famille Baker",
    "Lien familial soupçonné · patronyme Baker",
    "criminal",
  );
  const aod = await ensureGroup(
    "ledger-grp-aod",
    "AOD",
    "All Outfit Disciples · signalements dealers",
    "criminal",
  );
  await ensureGroup("ledger-grp-scorp", "S·CORP.", "Cabinet · mandats", "institution");
  await tagScorpTerritory("group:ledger-grp-scorp");

  const orphelinNames = [
    "Kaila Shellmaan",
    "Jade VOSS",
    "Jack Mendoza",
    "Percy DUDLEY",
    "Ernestio LOPEZ",
  ];
  const orphelinIds: string[] = [];
  for (const name of orphelinNames) {
    const row = name === "Jack Mendoza" ? await findJackMendoza() : await findPersonByName(name);
    if (!row) continue;
    orphelinIds.push(row.id);
    await ensureMembership(row.id, orphelin.id);
    memberships += 1;
  }
  for (let i = 0; i < orphelinIds.length; i++) {
    for (let j = i + 1; j < orphelinIds.length; j++) {
      await linkPersonPerson(
        orphelinIds[i],
        orphelinIds[j],
        "OBSERVATION",
        "nuage Orphelin",
        "RUMOR",
        `canon:orphelin-pair:${orphelinIds[i]}:${orphelinIds[j]}`,
        SRC,
      );
      edges += 1;
    }
  }

  const allPersons = await scorpDb.ledgerPerson.findMany({
    select: { id: true, displayName: true },
  });
  for (const person of allPersons) {
  if (!/\bbaker\b/i.test(person.displayName)) continue;
    await linkPersonGroupEdge(
      person.id,
      familleBaker.id,
      "OBSERVATION",
      "patronyme · lien soupçonné",
      "RUMOR",
      `canon:baker-suspect:${person.id}`,
      SRC,
    );
    edges += 1;
  }

  const noah = await findPersonByName("Noah LINDHOLM");
  if (noah) {
    await linkPersonGroupEdge(
      noah.id,
      aod.id,
      "OBSERVATION",
      "polo Cuir AOD",
      "CONFIRMED",
      "canon:noah-aod-rockford",
      `${SRC_HARVEST} · RAP Rockford 15/12`,
    );
    edges += 1;
  }

  const harvestPath =
    "/root/.local/state/cursor/agent-stores/cursor_agent_stores/u375692112/files/grand-livre/harvest-portail-2026-12-15.json";
  const harvest = JSON.parse(readFileSync(harvestPath, "utf8")) as {
    matters: Array<{
      origin?: string;
      client?: { id: string; displayName: string; aliases?: string[] };
    }>;
  };

  const scorp = await scorpDb.ledgerGroup.findUnique({ where: { id: "ledger-grp-scorp" } });
  const zachary = await scorpDb.ledgerPerson.findFirst({ where: { isZachary: true } });
  const commisByNorm = new Map<string, { id: string; clientId: string }>();

  const prunedSpokes = await scorpDb.ledgerEdge.deleteMany({
    where: { backfillKey: { startsWith: "canon:scorp-commis" } },
  });
  if (prunedSpokes.count > 0) {
    console.log(`Pass3 · arêtes commis↔Zachary retirées: ${prunedSpokes.count}`);
  }
  const commisTerritories = await scorpDb.ledgerNodeProfile.findMany({
    where: { linkedClientRecordId: { not: null }, nodeKey: { startsWith: "person:" } },
    select: { nodeKey: true },
  });
  for (const row of commisTerritories) {
    await scorpDb.ledgerNodeProfile.update({
      where: { nodeKey: row.nodeKey },
      data: { territoryEnabled: false, linkedClientRecordId: null },
    });
  }

  for (const m of harvest.matters) {
    if (m.origin !== "COMMIS_OFFICE" || !m.client) continue;
    const key = normName(m.client.displayName);
    if (commisByNorm.has(key)) continue;
    const person = await ensurePerson({
      displayName: m.client.displayName,
      aliases: m.client.aliases,
      notes: `${SRC_HARVEST} · commis d'office · client cabinet`,
    });
    commisByNorm.set(key, { id: person.id, clientId: m.client.id });
  }

  if (scorp) {
    for (const { id, clientId } of commisByNorm.values()) {
      await ensureMembership(id, scorp.id);
      memberships += 1;
      await ensureClientProfileLink(id, clientId);
    }
  }

  if (zachary) {
    await tagScorpTerritory(`person:${zachary.id}`);
    const lazarus = await findPersonByName("Lazarus Sinclair");
    if (lazarus) await tagScorpTerritory(`person:${lazarus.id}`);
  }

  return { edges, memberships };
}

/** Estreya / Carambar, renommage Jack Mendoza. */
export async function runInjectLedgerEnrichPass4() {
  const SRC = "[src:enrich-pass4-2026-12]";
  let edges = 0;
  let persons = 0;

  const jack = await findJackMendoza();
  if (jack) {
    const aliases = [
      ...new Set([
        ...jack.aliases,
        "Jack HARLAN",
        "Jack Harlan",
        ...(normName(jack.displayName) !== normName("Jack Mendoza") ? [jack.displayName] : []),
      ]),
    ];
    await scorpDb.ledgerPerson.update({
      where: { id: jack.id },
      data: {
        displayName: "Jack Mendoza",
        aliases,
        notes: [
          jack.notes,
          `${SRC} · adoption · porte désormais le nom Mendoza (ex Harlan)`,
        ]
          .filter(Boolean)
          .join("\n"),
      },
    });
    persons += 1;
  }

  const estreya = await ensurePerson({
    displayName: "Estreya",
    notes: `${SRC} · profil · goût marqué pour la torture`,
  });
  const carambar = await ensurePerson({
    displayName: "Professeur Carambar",
    aliases: ["Dr Carambar", "Carambar"],
    notes: `${SRC} · torture subie dans le passé (Estreya)`,
  });
  persons += 2;

  await linkPersonPerson(
    estreya.id,
    carambar.id,
    "RIVALRY",
    "a torturé (passé)",
    "CONFIRMED",
    "canon:estreya-carambar-torture",
    SRC,
    { detail: "Estreya a torturé le Professeur Carambar" },
  );
  edges += 1;
  await linkPersonPerson(
    estreya.id,
    carambar.id,
    "OBSERVATION",
    "penchant pour la torture",
    "RUMOR",
    "canon:estreya-torture-trait",
    SRC,
    { detail: "semble éprouver un goût pour la torture" },
  );
  edges += 1;

  const kaila =
    (await findPersonByName("Kaila Shellmaan")) ??
    (await findPersonByName("Keila Shellmaan"));
  if (kaila) {
    const aliases = [...new Set([...kaila.aliases, "Keila Shellmaan"])];
    if (aliases.length !== kaila.aliases.length) {
      await scorpDb.ledgerPerson.update({
        where: { id: kaila.id },
        data: { aliases },
      });
    }
    const primo = await ensureVehicle("PZR692", "PZR 692", {
      model: "Primo",
      notes: `${SRC} · custom`,
      ownerId: kaila.id,
    });
    await upsertLedgerEdge({
      fromKind: "person",
      fromId: kaila.id,
      toKind: "vehicle",
      toId: primo.id,
      category: "VEHICLE_USE",
      label: "Primo custom",
      certainty: "CONFIRMED",
      backfillKey: "canon:kaila-primo-pzr692",
      observation: { note: SRC },
    });
    edges += 1;
    void primo;
  }

  return { edges, persons };
}

async function main() {
  const stats = await runInjectLedgerCanon();
  const enrich = await runInjectLedgerEnrich();
  const pass2 = await runInjectLedgerEnrichPass2();
  const pass3 = await runInjectLedgerEnrichPass3();
  const pass4 = await runInjectLedgerEnrichPass4();
  console.log(
    `Injection Grand Livre OK · groupes=${stats.groups} personnes~=${stats.persons} memberships~=${stats.memberships + enrich.memberships + pass2.memberships + pass3.memberships} arêtes~=${stats.edges + enrich.edges + pass2.edges + pass3.edges + pass4.edges} lieux=${stats.places} véhicules=${stats.vehicles} sightings=${stats.sightings + pass2.sightings}`,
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