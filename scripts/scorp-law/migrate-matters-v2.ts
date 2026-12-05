/**
 * Backfill ClientRecord, Matter.clientRecordId et MatterAssignment LEAD (idempotent).
 * Usage : npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/migrate-matters-v2.ts
 */
import {
  AssignmentRole,
  MatterOrigin,
  MatterStatus,
  SiteRole,
  scorpDb,
} from "../../packages/db-scorp/src/index.ts";

async function pickFallbackLeadUserId(): Promise<string | null> {
  const ceo = await scorpDb.user.findFirst({ where: { isCeo: true }, select: { id: true } });
  if (ceo) return ceo.id;
  const manager = await scorpDb.user.findFirst({
    where: { siteRole: SiteRole.MANAGER },
    select: { id: true },
  });
  if (manager) return manager.id;
  const assistant = await scorpDb.user.findFirst({
    where: { siteRole: SiteRole.ASSISTANT },
    select: { id: true },
  });
  return assistant?.id ?? null;
}

async function ensureClientForMatter(matter: {
  id: string;
  number: string;
  clientUserId: string | null;
}): Promise<string> {
  const existing = await scorpDb.matter.findUnique({
    where: { id: matter.id },
    select: { clientRecordId: true },
  });
  if (existing?.clientRecordId) return existing.clientRecordId;

  if (matter.clientUserId) {
    const linked = await scorpDb.user.findUnique({
      where: { id: matter.clientUserId },
      include: { profile: true },
    });
    const displayName =
      linked?.profile?.displayName?.trim() ||
      linked?.discordUsername?.trim() ||
      "Client portail";
    let record = await scorpDb.clientRecord.findFirst({
      where: { linkedUserId: matter.clientUserId },
    });
    if (!record) {
      record = await scorpDb.clientRecord.create({
        data: {
          displayName,
          linkedUserId: matter.clientUserId,
        },
      });
    }
    await scorpDb.matter.update({
      where: { id: matter.id },
      data: {
        clientRecordId: record.id,
        clientUserId: matter.clientUserId,
        origin: MatterOrigin.RETAINER,
        status: MatterStatus.OPEN,
      },
    });
    return record.id;
  }

  const record = await scorpDb.clientRecord.create({
    data: {
      displayName: `Personne non renseignée · ${matter.number}`,
    },
  });
  await scorpDb.matter.update({
    where: { id: matter.id },
    data: {
      clientRecordId: record.id,
      origin: MatterOrigin.OTHER,
      status: MatterStatus.OPEN,
    },
  });
  return record.id;
}

async function ensureLeadAssignment(matterId: string, fallbackLeadId: string | null) {
  const hasLead = await scorpDb.matterAssignment.findFirst({
    where: { matterId, role: AssignmentRole.LEAD },
  });
  if (hasLead) return;

  const events = await scorpDb.matterEvent.findMany({
    where: { matterId, createdById: { not: null } },
    orderBy: { occurredAt: "asc" },
    take: 1,
    select: { createdById: true },
  });
  const creatorId = events[0]?.createdById ?? fallbackLeadId;
  if (!creatorId) {
    console.warn(`matter ${matterId} : pas de LEAD possible (aucun utilisateur staff)`);
    return;
  }

  await scorpDb.matterAssignment.upsert({
    where: { matterId_userId: { matterId, userId: creatorId } },
    create: {
      matterId,
      userId: creatorId,
      role: AssignmentRole.LEAD,
    },
    update: { role: AssignmentRole.LEAD },
  });
}

async function main() {
  const fallbackLeadId = await pickFallbackLeadUserId();
  const matters = await scorpDb.matter.findMany({
    select: { id: true, number: true, clientUserId: true },
  });

  for (const m of matters) {
    await ensureClientForMatter(m);
    await ensureLeadAssignment(m.id, fallbackLeadId);
  }

  const stillMissingClient = await scorpDb.matter.count({
    where: { clientRecordId: null },
  });
  const stillMissingLead = await scorpDb.matter.count({
    where: {
      assignments: { none: { role: AssignmentRole.LEAD } },
    },
  });

  console.log(
    `migrate-matters-v2 : ${matters.length} dossiers traités. clientRecordId manquants : ${stillMissingClient}, LEAD manquants : ${stillMissingLead}`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());
