/**
 * Noah LINDHOLM · 4e passager Sultan · Pacific 01/12 · pas de bracelet.
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/create-noah-lindholm-matter.ts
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
import { formatPersonName } from "../../apps/web-scorp/src/lib/client-record.ts";
import { loadCorporaRegistry, repoRootDir } from "./load-corpora-registry.ts";

const FACTS_AT = new Date("2026-12-01T22:41:00.000Z");
const OPENED_AT = new Date("2026-12-01T23:50:00.000Z");
const CHARGE_NOTE = "Chef provisoire · Pacific 01/12 · RA à obtenir. Confirmation DOJ en attente.";

const PACIFIC_REF = `Pacific Bank · 01/12/2026 · 4e passager du Sultan (quatre masqués).
Co-accusés : Flint SCORP-2026-1819, Cosmo SCORP-2026-5709, Mercer SCORP-2026-6248.
Noah LINDHOLM : interpellé sur l'épisode Pacific, pas de bracelet électronique (info RP cabinet).`;

type SevenInfraction = {
  id: string;
  article: string;
  label: string;
  category: string;
  fineBase: number;
  custodyMinutesBase: number;
};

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
  if (!u) throw new Error("staff introuvable");
  return u.id;
}

async function main() {
  const displayName = formatPersonName("Noah Lindholm");
  const exists = await scorpDb.clientRecord.findFirst({
    where: { displayName: { equals: displayName, mode: "insensitive" } },
    include: { matters: true },
  });
  if (exists?.matters.length) {
    console.log("Déjà là", exists.matters.map((m) => m.number));
    return;
  }

  const userId = await staffId();
  const corpusKey = loadCorporaRegistry().defaultCorpusKey;
  const title = "Pacific Bank · Noah LINDHOLM · 01/12";

  const number = await scorpDb.$transaction(async (tx) => {
    const client =
      exists ??
      (await tx.clientRecord.create({
        data: { displayName, createdById: userId },
      }));

    const n = await allocateMatterNumber(tx, OPENED_AT);
    const matter = await tx.matter.create({
      data: {
        number: n,
        title,
        type: "PENAL",
        clientRecordId: client.id,
        origin: MatterOrigin.COMMIS_OFFICE,
        status: MatterStatus.OPEN,
        procedureHint:
          "4e passager Sultan · Pacific 01/12. Pas de bracelet électronique. Co-accusés Flint, Cosmo, Mercer. RA / commis à compléter si mandat.",
        factsAt: FACTS_AT,
        openedAt: OPENED_AT,
        legalCorpusKey: corpusKey,
        titleLocked: true,
      },
    });
    await tx.matterAssignment.create({
      data: {
        matterId: matter.id,
        userId,
        role: AssignmentRole.LEAD,
        assignedById: userId,
      },
    });
    const inf = loadInfraction("ART403", corpusKey);
    if (inf) {
      await tx.matterCharge.create({
        data: {
          matterId: matter.id,
          sortOrder: 0,
          corpusKey,
          infractionId: inf.id,
          infractionCode: inf.article,
          label: inf.label,
          category: inf.category,
          baseFine: inf.fineBase,
          baseJailMinutes: inf.custodyMinutesBase,
          qty: 1,
          prosecutionStatus: MatterChargeProsecutionStatus.ARRESTED,
          trialNotes: "Braquage Pacific (403 Cir.Agg.) à confirmer. " + CHARGE_NOTE,
        },
      });
    }
    await tx.matterInternalNote.create({
      data: {
        matterId: matter.id,
        authorUserId: userId,
        content: PACIFIC_REF,
        pinned: true,
      },
    });
    return n;
  });

  console.log(`OK ${number} · ${title}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());