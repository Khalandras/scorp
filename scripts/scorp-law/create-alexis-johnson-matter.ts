/**
 * Fiche Alexis JOHNSON (frère de Mike, Paleto 06/12, bracelet).
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/create-alexis-johnson-matter.ts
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

const MIKE_MATTER_NUMBER = "SCORP-2026-6402";
const PHONE_RP = "55541751";
const CHARGE_NOTE = "Chef issu du contexte RP / même soirée que Mike. RA Alexis non reçu. Confirmation DOJ en attente.";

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

async function resolveStaffUserId(): Promise<string> {
  const prefer = await scorpDb.user.findFirst({
    where: { siteRole: { in: ["CEO", "MANAGER"] } },
    orderBy: { createdAt: "asc" },
  });
  if (prefer) return prefer.id;
  const fallback = await scorpDb.user.findFirst({
    where: { siteRole: { in: ["ASSISTANT"] } },
    orderBy: { createdAt: "asc" },
  });
  if (!fallback) throw new Error("aucun utilisateur staff");
  return fallback.id;
}

async function main() {
  const staffId = await resolveStaffUserId();
  const corpusKey = loadCorporaRegistry().defaultCorpusKey;
  const displayName = formatPersonName("Alexis Johnson");

  const existing = await scorpDb.clientRecord.findFirst({
    where: { displayName: { equals: displayName, mode: "insensitive" } },
    include: { matters: { select: { number: true, title: true } } },
  });
  if (existing?.matters.length) {
    console.log(`Déjà en base : ${existing.displayName}`, existing.matters);
    return;
  }

  const mike = await scorpDb.matter.findUnique({
    where: { number: MIKE_MATTER_NUMBER },
    select: { id: true, number: true, openedAt: true, factsAt: true },
  });
  if (!mike) throw new Error(`affaire Mike introuvable ${MIKE_MATTER_NUMBER}`);

  const factsAt = mike.factsAt ?? new Date("2026-12-06T23:30:00.000Z");
  const openedAt = mike.openedAt;

  const title = "Fusillade Paleto · Alexis JOHNSON · 06/12";
  const procedureHint =
    "Bracelet électronique (contrôle avant jugement). Même soirée / même affaire que Mike JOHNSON (6402). DA obstruction à la justice prévue, pas encore reçu au cabinet. RA LSPD Alexis pas encore reçu.";

  const matterNumber = await scorpDb.$transaction(async (tx) => {
    const client =
      existing ??
      (await tx.clientRecord.create({
        data: {
          displayName,
          phoneRp: PHONE_RP,
          notes: `Frère de Mike JOHNSON (${MIKE_MATTER_NUMBER}). Tél. jeu ${PHONE_RP}.`,
          createdById: staffId,
        },
      }));

    if (existing && !existing.phoneRp) {
      await tx.clientRecord.update({
        where: { id: client.id },
        data: { phoneRp: PHONE_RP },
      });
    }

    const number = await allocateMatterNumber(tx, openedAt);
    const matter = await tx.matter.create({
      data: {
        number,
        title,
        type: "PENAL",
        clientRecordId: client.id,
        origin: MatterOrigin.COMMIS_OFFICE,
        status: MatterStatus.OPEN,
        procedureHint,
        factsAt,
        openedAt,
        legalCorpusKey: corpusKey,
        titleLocked: true,
      },
    });
    await tx.matterAssignment.create({
      data: {
        matterId: matter.id,
        userId: staffId,
        role: AssignmentRole.LEAD,
        assignedById: staffId,
      },
    });

    const chargeIds = [
      { id: "ART303", trialNotes: "Fusillade Paleto, même épisode que Mike. " + CHARGE_NOTE },
      {
        id: "ART314",
        trialNotes: "Obstruction évoquée RP · DA cabinet non reçu. " + CHARGE_NOTE,
      },
    ];
    let sortOrder = 0;
    for (const ch of chargeIds) {
      const inf = loadInfraction(ch.id, corpusKey);
      if (!inf) continue;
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
          qty: 1,
          prosecutionStatus: MatterChargeProsecutionStatus.ARRESTED,
          trialNotes: ch.trialNotes,
        },
      });
    }

    await tx.matterInternalNote.create({
      data: {
        matterId: matter.id,
        authorUserId: staffId,
        content:
          `Lien frère Mike ${MIKE_MATTER_NUMBER}. Interpellation même soir 06/12 Paleto (coups de feu, Mike blessé par balle). Bracelet posé en jeu. Classeur avocat : En cours.\n` +
          `RA Alexis à importer quand reçu. Ne pas confondre avec le RA Mike (RAP-2024-0060 sur 6402).`,
        pinned: true,
      },
    });

    return matter.number;
  });

  await scorpDb.matterInternalNote.create({
    data: {
      matterId: mike.id,
      authorUserId: staffId,
      content: `Frère Alexis JOHNSON : dossier séparé ${matterNumber} (tél. ${PHONE_RP}, bracelet). Même affaire Paleto 06/12.`,
      pinned: false,
    },
  });

  console.log(`OK ${matterNumber} · ${title} · client ${displayName} · ${PHONE_RP}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());