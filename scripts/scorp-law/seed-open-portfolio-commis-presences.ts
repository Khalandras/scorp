/**
 * Portefeuille commis ouvert : Lazarus LEAD + présences manquantes (Lazarus comparution, Zachary co).
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/seed-open-portfolio-commis-presences.ts
 *        … --dry-run
 */
import {
  AssignmentRole,
  MatterStatus,
  scorpDb,
} from "../../packages/db-scorp/src/index.ts";
import { parisDayRangeUtc } from "../../apps/web-scorp/src/lib/commis/commis-week.ts";
import { matterEventLabel } from "../../apps/web-scorp/src/lib/matter/matter-event-types.ts";

const KEEP_OPEN = [
  "SCORP-2026-5709",
  "SCORP-2026-6248",
  "SCORP-2026-7114",
  "SCORP-2026-4343",
  "SCORP-2026-3370",
] as const;

const LAZARUS_NAME = "Lazarus Sinclair";
const ZACHARY_NAME = "Zachary Sinclair";
const LOCATION = "MRPD";

type PresenceSeed = {
  matterNumber: (typeof KEEP_OPEN)[number];
  startedAt: string;
  notes?: string;
};

/** Dossiers sans présence en base (dates alignées RA / gdoc). */
const PRESENCE_SEEDS: PresenceSeed[] = [
  {
    matterNumber: "SCORP-2026-4343",
    startedAt: "2026-12-05T01:23:00.000Z",
    notes: "GAV Rockford 05/12 · lecture droits RA",
  },
  {
    matterNumber: "SCORP-2026-3370",
    startedAt: "2026-12-09T00:35:00.000Z",
    notes: "GAV bijouterie poursuite 09/12 · lecture droits RA",
  },
  {
    matterNumber: "SCORP-2026-7114",
    startedAt: "2026-12-09T00:28:00.000Z",
    notes: "GAV Noah Pacific gdoc · Miranda 00h28 · avocat Sinclair",
  },
];

const dryRun = process.argv.includes("--dry-run");

async function staffUserId(): Promise<string> {
  const u = await scorpDb.user.findFirst({
    where: { siteRole: { in: ["CEO", "MANAGER"] } },
    orderBy: { createdAt: "asc" },
  });
  if (!u) throw new Error("staff manquant");
  return u.id;
}

async function resolveLawyerId(displayName: string): Promise<string> {
  const u = await scorpDb.user.findFirst({
    where: { profile: { displayName: { equals: displayName, mode: "insensitive" } } },
    select: { id: true },
  });
  if (!u) throw new Error(`utilisateur introuvable: ${displayName}`);
  return u.id;
}

async function ensureLazarusLead(
  matterId: string,
  lazarusId: string,
  zacharyId: string,
  assignedById: string,
) {
  const rows = await scorpDb.matterAssignment.findMany({ where: { matterId } });
  const lead = rows.find((r) => r.role === AssignmentRole.LEAD);
  const lazarusRow = rows.find((r) => r.userId === lazarusId);
  const zacharyRow = rows.find((r) => r.userId === zacharyId);

  if (lead?.userId === lazarusId && zacharyRow) {
    console.log("  LEAD déjà Lazarus");
    return;
  }

  if (dryRun) {
    console.log("  WOULD set LEAD Lazarus, Zachary ASSOCIATE si absent");
    return;
  }

  if (lead && lead.userId === zacharyId) {
    await scorpDb.matterAssignment.update({
      where: { id: lead.id },
      data: { role: AssignmentRole.ASSOCIATE },
    });
  } else if (lead && lead.userId !== lazarusId) {
    await scorpDb.matterAssignment.delete({ where: { id: lead.id } });
  }

  if (!lazarusRow) {
    await scorpDb.matterAssignment.create({
      data: {
        matterId,
        userId: lazarusId,
        role: AssignmentRole.LEAD,
        assignedById,
      },
    });
  } else if (lazarusRow.role !== AssignmentRole.LEAD) {
    await scorpDb.matterAssignment.update({
      where: { id: lazarusRow.id },
      data: { role: AssignmentRole.LEAD },
    });
  }

  if (!zacharyRow && zacharyId !== lazarusId) {
    await scorpDb.matterAssignment.create({
      data: {
        matterId,
        userId: zacharyId,
        role: AssignmentRole.ASSOCIATE,
        assignedById,
      },
    });
  } else if (zacharyRow && zacharyRow.role === AssignmentRole.LEAD) {
    await scorpDb.matterAssignment.update({
      where: { id: zacharyRow.id },
      data: { role: AssignmentRole.ASSOCIATE },
    });
  }
}

async function createPresencePair(
  matterId: string,
  startedAt: Date,
  lazarusId: string,
  zacharyId: string,
  createdById: string,
  notes: string | null,
) {
  const existing = await scorpDb.commisPresence.findFirst({
    where: {
      matterId,
      startedAt,
      lawyerUserId: lazarusId,
      primaryPresenceId: null,
    },
  });
  if (existing) {
    console.log("  présence déjà là", startedAt.toISOString());
    return;
  }

  if (dryRun) {
    console.log("  WOULD create pair", startedAt.toISOString());
    return;
  }

  const primary = await scorpDb.commisPresence.create({
    data: {
      matterId,
      lawyerUserId: lazarusId,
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
      lawyerUserId: zacharyId,
      startedAt,
      location: LOCATION,
      actComparution: false,
      pleaStatus: "PENDING",
      trialStatus: "PENDING",
      createdByUserId: createdById,
      notes: notes ? `Co-conseil · ${notes}` : "Co-conseil",
    },
  });

  const { gte, lt } = parisDayRangeUtc(startedAt);
  const existingEvent = await scorpDb.matterEvent.findFirst({
    where: {
      matterId,
      label: { startsWith: "Comparution" },
      occurredAt: { gte, lt },
    },
  });
  if (!existingEvent) {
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
  const assignedById = await staffUserId();
  const lazarusId = await resolveLawyerId(LAZARUS_NAME);
  const zacharyId = await resolveLawyerId(ZACHARY_NAME);

  const matters = await scorpDb.matter.findMany({
    where: { number: { in: [...KEEP_OPEN] }, status: MatterStatus.OPEN },
    select: { id: true, number: true, title: true },
    orderBy: { number: "asc" },
  });

  if (matters.length !== KEEP_OPEN.length) {
    const found = new Set(matters.map((m) => m.number));
    const miss = KEEP_OPEN.filter((n) => !found.has(n));
    throw new Error(`dossiers OPEN manquants: ${miss.join(", ")}`);
  }

  console.log(dryRun ? "DRY-RUN" : "RUN", `${matters.length} dossiers`);

  for (const m of matters) {
    console.log(`\n${m.number} ${m.title}`);
    await ensureLazarusLead(m.id, lazarusId, zacharyId, assignedById);
  }

  for (const seed of PRESENCE_SEEDS) {
    const m = matters.find((x) => x.number === seed.matterNumber);
    if (!m) continue;
    console.log(`\nPrésence ${seed.matterNumber} @ ${seed.startedAt}`);
    await createPresencePair(
      m.id,
      new Date(seed.startedAt),
      lazarusId,
      zacharyId,
      assignedById,
      seed.notes ?? null,
    );
  }

  if (!dryRun) {
    for (const num of KEEP_OPEN) {
      const m = matters.find((x) => x.number === num)!;
      const n = await scorpDb.commisPresence.count({ where: { matterId: m.id } });
      const lead = await scorpDb.matterAssignment.findFirst({
        where: { matterId: m.id, role: AssignmentRole.LEAD },
        include: { user: { include: { profile: true } } },
      });
      console.log(`CHECK ${num} P=${n} LEAD=${lead?.user.profile?.displayName ?? "?"}`);
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());