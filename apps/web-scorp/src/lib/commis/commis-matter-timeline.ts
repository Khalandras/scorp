import { revalidatePath } from "next/cache";
import { scorpDb } from "@khalandras/db-scorp";
import { parisDayRangeUtc } from "@/lib/commis/commis-week";
import { matterEventLabel } from "@/lib/matter/matter-event-types";

const LABEL_PREFIX = "Comparution";
const EVENT_TYPE = "COMPARUTION" as const;

/** PATCH présence : synchro fil uniquement si acte principal et horaire ou comparution changent. */
export function shouldSyncCommisPresenceTimelineOnPatch(
  before: { primaryPresenceId: string | null },
  patch: { startedAt?: string; actComparution?: boolean },
): boolean {
  return (
    !before.primaryPresenceId &&
    (patch.startedAt !== undefined || patch.actComparution !== undefined)
  );
}

export async function syncCommisPresenceTimelineEvent(opts: {
  matterId: string;
  startedAt: Date;
  location: string;
  createdByUserId: string;
}) {
  const { matterId, startedAt, createdByUserId } = opts;
  const { gte, lt } = parisDayRangeUtc(startedAt);

  const existing = await scorpDb.matterEvent.findFirst({
    where: {
      matterId,
      label: { startsWith: LABEL_PREFIX },
      occurredAt: { gte, lt },
    },
  });
  if (existing) {
    await scorpDb.matterEvent.update({
      where: { id: existing.id },
      data: {
        occurredAt: startedAt,
        eventType: EVENT_TYPE,
        label: matterEventLabel(EVENT_TYPE),
      },
    });
    revalidatePath(`/portal/matters/${matterId}`);
    return;
  }

  await scorpDb.matterEvent.create({
    data: {
      matterId,
      occurredAt: startedAt,
      eventType: EVENT_TYPE,
      label: matterEventLabel(EVENT_TYPE),
      description: null,
      createdById: createdByUserId,
    },
  });
  revalidatePath(`/portal/matters/${matterId}`);
}

export async function removeCommisPresenceTimelineForDay(matterId: string, startedAt: Date) {
  const { gte, lt } = parisDayRangeUtc(startedAt);
  await scorpDb.matterEvent.deleteMany({
    where: {
      matterId,
      label: { startsWith: LABEL_PREFIX },
      occurredAt: { gte, lt },
    },
  });
  revalidatePath(`/portal/matters/${matterId}`);
}

export async function syncMatterOpenedAtToSinglePresence(matterId: string, startedAt: Date) {
  const count = await scorpDb.commisPresence.count({ where: { matterId } });
  if (count !== 1) return;
  await scorpDb.matter.update({ where: { id: matterId }, data: { openedAt: startedAt } });
}