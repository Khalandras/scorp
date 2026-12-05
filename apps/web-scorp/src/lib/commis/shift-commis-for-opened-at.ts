import { scorpDb } from "@khalandras/db-scorp";

export async function shiftCommisPresencesForOpenedAtDelta(
  matterId: string,
  deltaMs: number,
): Promise<{ shifted: number }> {
  if (deltaMs === 0) return { shifted: 0 };

  const presences = await scorpDb.commisPresence.findMany({
    where: { matterId },
    select: { id: true, startedAt: true, endedAt: true },
  });
  if (presences.length === 0) return { shifted: 0 };

  for (const p of presences) {
    await scorpDb.commisPresence.update({
      where: { id: p.id },
      data: {
        startedAt: new Date(p.startedAt.getTime() + deltaMs),
        endedAt: p.endedAt ? new Date(p.endedAt.getTime() + deltaMs) : null,
      },
    });
  }
  return { shifted: presences.length };
}