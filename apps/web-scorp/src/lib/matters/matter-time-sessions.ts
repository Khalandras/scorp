import { MatterEventType, MatterTimeSessionKind, scorpDb } from "@khalandras/db-scorp";

function eventTypeForKind(kind: MatterTimeSessionKind): MatterEventType {
  switch (kind) {
    case MatterTimeSessionKind.GAV:
      return MatterEventType.GAV;
    case MatterTimeSessionKind.AUDIENCE:
      return MatterEventType.COMPARUTION;
    case MatterTimeSessionKind.PROCES:
      return MatterEventType.PROCEDURE_ADVANCED;
    default:
      return MatterEventType.OTHER;
  }
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h} h ${m} min`;
  return `${m} min`;
}

export async function startMatterTimeSession(opts: {
  matterId: string;
  userId: string;
  kind: MatterTimeSessionKind;
  nightEmergency?: boolean;
}) {
  const open = await scorpDb.matterTimeSession.findFirst({
    where: { matterId: opts.matterId, userId: opts.userId, endedAt: null },
  });
  if (open) throw new Error("session_already_open");
  return scorpDb.matterTimeSession.create({
    data: {
      matterId: opts.matterId,
      userId: opts.userId,
      kind: opts.kind,
      startedAt: new Date(),
      nightEmergency: opts.nightEmergency ?? false,
    },
  });
}

export async function closeMatterTimeSession(opts: {
  matterId: string;
  sessionId: string;
  userId: string;
  summary?: string;
  createdById: string;
}) {
  const session = await scorpDb.matterTimeSession.findFirst({
    where: { id: opts.sessionId, matterId: opts.matterId, userId: opts.userId, endedAt: null },
  });
  if (!session) return null;
  const endedAt = new Date();
  const durationSeconds = Math.max(0, Math.floor((endedAt.getTime() - session.startedAt.getTime()) / 1000));
  const label = `${opts.summary ?? session.kind} · ${formatDuration(durationSeconds)}`;
  const event = await scorpDb.matterEvent.create({
    data: {
      matterId: opts.matterId,
      occurredAt: endedAt,
      eventType: eventTypeForKind(session.kind),
      label,
      description: opts.summary,
      createdById: opts.createdById,
    },
  });
  return scorpDb.matterTimeSession.update({
    where: { id: session.id },
    data: {
      endedAt,
      durationSeconds,
      summary: opts.summary,
      matterEventId: event.id,
    },
  });
}

export async function getOpenTimeSessionForUser(userId: string) {
  return scorpDb.matterTimeSession.findFirst({
    where: { userId, endedAt: null },
    include: { matter: { select: { id: true, number: true, title: true } } },
  });
}