/**
 * Jade VOSS, Jack HARLAN, Kaila SHELLMAAN · chefs provisoires MDT · 1er déplacement commis.
 * Usage: cd apps/web-scorp && npx tsx --env-file=.env ../../scripts/scorp-law/import-commis-brinks-trio-dec2026.ts
 */
import {
  AssignmentRole,
  MatterChargeProsecutionStatus,
  MatterOrigin,
  MatterStatus,
  scorpDb,
} from "../../packages/db-scorp/src/index.ts";
import { readFileSync } from "node:fs";
import path from "node:path";
import { allocateMatterNumber } from "../../apps/web-scorp/src/lib/matter/allocate-matter-number.ts";
import { parisDayRangeUtc } from "../../apps/web-scorp/src/lib/commis/commis-week.ts";
import { matterEventLabel } from "../../apps/web-scorp/src/lib/matter/matter-event-types.ts";
import { formatPersonName } from "../../apps/web-scorp/src/lib/client-record.ts";
import { loadCorporaRegistry, repoRootDir } from "./load-corpora-registry.ts";

const CHARGE_NOTE =
  "Chef allégué police / MDT · RA LSPD et audition absents · Confirmation DOJ en attente.";
const LOCATION = "MRPD";
const ZACHARY = "Zachary Sinclair";
const LAZARUS = "Lazarus Sinclair";

type SevenInfraction = {
  id: string;
  article: string;
  label: string;
  category: string;
  fineBase: number;
  custodyMinutesBase: number;
};

type ChargeSeed = { id: string; qty?: number; trialNotes: string };

type MatterSeed = {
  clientName: string;
  title: string;
  factsAt: Date;
  openedAt: Date;
  presenceAt: Date;
  procedureHint: string;
  internalNote: string;
  charges: ChargeSeed[];
};

const BRINKS_PAIR_NOTE =
  "Co-accusés présumés sur épisode fourgon blindé (Brinks). Procédure distincte par personne tant que le RA ne dit pas l'inverse.";

const MATTERS: MatterSeed[] = [
  {
    clientName: "Jade Voss",
    title: "GAV · Jade VOSS · meurtre / otages · 14/12",
    factsAt: new Date("2026-12-14T20:00:00.000Z"),
    openedAt: new Date("2026-12-14T20:30:00.000Z"),
    presenceAt: new Date("2026-12-14T21:00:00.000Z"),
    procedureHint:
      "Chefs provisoires MDT : meurtre, prise d'otage, refus d'obtempérer. Épisode à préciser (≠ dossier fourgon Jack/Kaila tant que RA ne relie pas). Pas d'interrogatoire ni RA en base.",
    internalNote:
      "Premier déplacement commis 14/12 sans RA. Victime listée Pacific (Noah dossier) ≠ présomption d'identité unique en RP à clarifier.",
    charges: [
      {
        id: "ART202",
        trialNotes:
          "Meurtre au second degré allégué. Si pas de décès : requalifier tentative (102-2). " + CHARGE_NOTE,
      },
      { id: "ART208", trialNotes: "Prise d'otage / kidnapping (libellé MDT). " + CHARGE_NOTE },
      { id: "ART301", trialNotes: "Refus d'obtempérer. " + CHARGE_NOTE },
    ],
  },
  {
    clientName: "Jack Harlan",
    title: "Fourgon Brinks · Jack HARLAN · 14/12",
    factsAt: new Date("2026-12-14T19:00:00.000Z"),
    openedAt: new Date("2026-12-14T20:45:00.000Z"),
    presenceAt: new Date("2026-12-14T21:25:00.000Z"),
    procedureHint:
      "Chefs provisoires MDT : braquage fourgon blindé Brinks, refus, arme, kidnapping agent public, tentative meurtre sur agent. Co-accusée Shellmaan. Pas d'interrogatoire ni RA.",
    internalNote: BRINKS_PAIR_NOTE,
    charges: [
      {
        id: "ART403",
        trialNotes: "Braquage fourgon blindé (403 Cir.Agg. Brinks). " + CHARGE_NOTE,
      },
      { id: "ART301", trialNotes: "Refus d'obtempérer. " + CHARGE_NOTE },
      {
        id: "ART701_3_2",
        trialNotes: "Possession arme cat. B (type / série à confirmer RA). " + CHARGE_NOTE,
      },
      {
        id: "ART208",
        trialNotes: "Kidnapping agent LSPD / État (208 Cir.Agg. agent public). " + CHARGE_NOTE,
      },
      {
        id: "ART202",
        trialNotes:
          "Tentative meurtre sur agent (202 + tentative 102-2, pas chef autonome). " + CHARGE_NOTE,
      },
    ],
  },
  {
    clientName: "Kaila Shellmaan",
    title: "Fourgon Brinks · Kaila SHELLMAAN · 14/12",
    factsAt: new Date("2026-12-14T19:00:00.000Z"),
    openedAt: new Date("2026-12-14T21:00:00.000Z"),
    presenceAt: new Date("2026-12-14T21:50:00.000Z"),
    procedureHint:
      "Mêmes faits présumés que Jack HARLAN (fourgon Brinks) jusqu'à RA distinct. Pas d'interrogatoire ni RA.",
    internalNote: BRINKS_PAIR_NOTE,
    charges: [
      {
        id: "ART403",
        trialNotes: "Complicité braquage fourgon blindé Brinks. " + CHARGE_NOTE,
      },
      { id: "ART301", trialNotes: "Complicité refus d'obtempérer. " + CHARGE_NOTE },
      {
        id: "ART701_3_2",
        trialNotes: "Complicité possession arme cat. B (à confirmer). " + CHARGE_NOTE,
      },
      {
        id: "ART208",
        trialNotes: "Complicité kidnapping agent (208 agg. agent). " + CHARGE_NOTE,
      },
      {
        id: "ART202",
        trialNotes: "Complicité tentative meurtre agent (202 + 102-2). " + CHARGE_NOTE,
      },
    ],
  },
];

function loadInfraction(id: string, corpusKey: string): SevenInfraction | null {
  const root = path.join(repoRootDir(), "content/scorp-law/sentence-seven", corpusKey);
  const list = JSON.parse(readFileSync(path.join(root, "infractions.json"), "utf8")) as SevenInfraction[];
  return list.find((i) => i.id === id) ?? null;
}

async function staffId() {
  const u = await scorpDb.user.findFirst({
    where: { siteRole: { in: ["CEO", "MANAGER"] } },
    orderBy: { createdAt: "asc" },
  });
  if (!u) throw new Error("staff manquant");
  return u.id;
}

async function lawyerId(name: string) {
  const u = await scorpDb.user.findFirst({
    where: { profile: { displayName: { equals: name, mode: "insensitive" } } },
    select: { id: true },
  });
  if (!u) throw new Error(`avocat introuvable: ${name}`);
  return u.id;
}

async function createPresencePair(
  matterId: string,
  startedAt: Date,
  zacharyId: string,
  lazarusId: string,
  createdById: string,
  notes: string,
) {
  const existing = await scorpDb.commisPresence.findFirst({
    where: { matterId, startedAt },
  });
  if (existing) {
    console.log("  présence déjà enregistrée", startedAt.toISOString());
    return;
  }
  const primary = await scorpDb.commisPresence.create({
    data: {
      matterId,
      lawyerUserId: zacharyId,
      startedAt,
      location: LOCATION,
      actComparution: true,
      pleaStatus: "PENDING",
      trialStatus: "PENDING",
      createdByUserId: createdById,
      notes,
    },
  });
  await scorpDb.commisPresence.create({
    data: {
      matterId,
      primaryPresenceId: primary.id,
      lawyerUserId: lazarusId,
      startedAt,
      location: LOCATION,
      actComparution: false,
      pleaStatus: "PENDING",
      trialStatus: "PENDING",
      createdByUserId: createdById,
      notes: `Co-conseil · ${notes}`,
    },
  });
  const { gte, lt } = parisDayRangeUtc(startedAt);
  const ev = await scorpDb.matterEvent.findFirst({
    where: { matterId, label: { startsWith: "Comparution" }, occurredAt: { gte, lt } },
  });
  if (!ev) {
    await scorpDb.matterEvent.create({
      data: {
        matterId,
        occurredAt: startedAt,
        eventType: "COMPARUTION",
        label: matterEventLabel("COMPARUTION"),
        createdById: createdById,
      },
    });
  }
}

async function main() {
  const staff = await staffId();
  const zacharyId = await lawyerId(ZACHARY);
  const lazarusId = await lawyerId(LAZARUS);
  const corpusKey = loadCorporaRegistry().defaultCorpusKey;

  for (const spec of MATTERS) {
    const dup = await scorpDb.matter.findFirst({
      where: { title: spec.title },
      select: { number: true },
    });
    if (dup) {
      console.log("SKIP", dup.number, spec.title);
      continue;
    }

    const displayName = formatPersonName(spec.clientName);
    const matterNumber = await scorpDb.$transaction(async (tx) => {
      let client = await tx.clientRecord.findFirst({
        where: { displayName: { equals: displayName, mode: "insensitive" } },
      });
      if (!client) {
        client = await tx.clientRecord.create({
          data: { displayName, createdById: staff },
        });
      }

      const number = await allocateMatterNumber(tx, spec.openedAt);
      const matter = await tx.matter.create({
        data: {
          number,
          title: spec.title,
          type: "PENAL",
          clientRecordId: client.id,
          origin: MatterOrigin.COMMIS_OFFICE,
          status: MatterStatus.OPEN,
          procedureHint: spec.procedureHint,
          factsAt: spec.factsAt,
          openedAt: spec.openedAt,
          legalCorpusKey: corpusKey,
          titleLocked: true,
        },
      });

      await tx.matterAssignment.create({
        data: { matterId: matter.id, userId: zacharyId, role: AssignmentRole.LEAD, assignedById: staff },
      });
      await tx.matterAssignment.create({
        data: {
          matterId: matter.id,
          userId: lazarusId,
          role: AssignmentRole.ASSOCIATE,
          assignedById: staff,
        },
      });

      await tx.matterEvent.create({
        data: {
          matterId: matter.id,
          eventType: "CABINET_TAKEN",
          label: "Prise en charge cabinet",
          description: "Ouverture dossier · chefs provisoires MDT",
          occurredAt: spec.openedAt,
          createdById: staff,
        },
      });

      let sortOrder = 0;
      for (const ch of spec.charges) {
        const inf = loadInfraction(ch.id, corpusKey);
        if (!inf) {
          console.warn("  infraction manquante", ch.id);
          continue;
        }
        await tx.matterCharge.create({
          data: {
            matterId: matter.id,
            sortOrder: sortOrder++,
            corpusKey,
            infractionId: inf.id,
            infractionCode: inf.article,
            label: inf.label,
            category: inf.category,
            baseFine: inf.fineBase,
            baseJailMinutes: inf.custodyMinutesBase,
            qty: ch.qty ?? 1,
            prosecutionStatus: MatterChargeProsecutionStatus.ARRESTED,
            trialNotes: ch.trialNotes,
          },
        });
      }

      await tx.matterInternalNote.create({
        data: { matterId: matter.id, authorUserId: staff, content: spec.internalNote },
      });

      return { number, id: matter.id };
    });

    console.log("OK", matterNumber.number, spec.title);
    await createPresencePair(
      matterNumber.id,
      spec.presenceAt,
      zacharyId,
      lazarusId,
      staff,
      "Premier déplacement commis MRPD · pas d'interrogatoire",
    );
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());