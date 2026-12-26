import {
  type CommisActBillingStatus,
  scorpDb,
} from "../../../packages/db-scorp/src/index.ts";
import { parisDayRangeUtc } from "../../../apps/web-scorp/src/lib/commis/commis-week.ts";
import { matterEventLabel } from "../../../apps/web-scorp/src/lib/matter/matter-event-types.ts";

export const COMMIS_LOCATION_MRPD = "MRPD";

export type CommisPresenceBilling = {
  actComparution: boolean;
  pleaStatus: CommisActBillingStatus;
  trialStatus: CommisActBillingStatus;
};

export async function scriptStaffUserId(): Promise<string> {
  const u = await scorpDb.user.findFirst({
    where: { siteRole: { in: ["CEO", "MANAGER"] } },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  if (!u) throw new Error("staff manquant");
  return u.id;
}

export async function lawyerUserIdByDisplayName(name: string): Promise<string> {
  const u = await scorpDb.user.findFirst({
    where: { profile: { displayName: { equals: name, mode: "insensitive" } } },
    select: { id: true },
  });
  if (!u) throw new Error(`avocat introuvable: ${name}`);
  return u.id;
}

async function syncComparutionEvent(
  matterId: string,
  startedAt: Date,
  createdById: string,
) {
  const { gte, lt } = parisDayRangeUtc(startedAt);
  const ev = await scorpDb.matterEvent.findFirst({
    where: {
      matterId,
      eventType: "COMPARUTION",
      occurredAt: { gte, lt },
    },
  });
  if (ev) return;
  await scorpDb.matterEvent.create({
    data: {
      matterId,
      occurredAt: startedAt,
      eventType: "COMPARUTION",
      label: matterEventLabel("COMPARUTION"),
      createdById,
    },
  });
}

/** Crée ou met à jour l'acte principal (+ co-conseil optionnel) pour le bordereau commis. */
export async function upsertCommisPresencesForMatter(input: {
  matterId: string;
  startedAt: Date;
  createdByUserId: string;
  leadLawyerUserId: string;
  associateLawyerUserId?: string | null;
  location?: string;
  notes?: string;
  billing: CommisPresenceBilling;
  syncComparutionTimeline?: boolean;
}): Promise<"created" | "updated" | "skipped"> {
  const location = input.location ?? COMMIS_LOCATION_MRPD;
  const notes = input.notes ?? "";
  const syncTimeline = input.syncComparutionTimeline ?? input.billing.actComparution;

  const existingPrimary = await scorpDb.commisPresence.findFirst({
    where: { matterId: input.matterId, primaryPresenceId: null },
    include: { coCounselPresences: true },
  });

  if (existingPrimary) {
    const ids = [existingPrimary.id, ...existingPrimary.coCounselPresences.map((c) => c.id)];
    for (const id of ids) {
      const isCo = id !== existingPrimary.id;
      await scorpDb.commisPresence.update({
        where: { id },
        data: {
          startedAt: input.startedAt,
          location,
          actComparution: isCo ? false : input.billing.actComparution,
          pleaStatus: input.billing.pleaStatus,
          trialStatus: input.billing.trialStatus,
          notes: isCo ? (notes ? `Co-conseil · ${notes}` : "Co-conseil") : notes,
        },
      });
    }
    if (syncTimeline) {
      await syncComparutionEvent(input.matterId, input.startedAt, input.createdByUserId);
    }
    return "updated";
  }

  const primary = await scorpDb.commisPresence.create({
    data: {
      matterId: input.matterId,
      lawyerUserId: input.leadLawyerUserId,
      startedAt: input.startedAt,
      location,
      actComparution: input.billing.actComparution,
      pleaStatus: input.billing.pleaStatus,
      trialStatus: input.billing.trialStatus,
      createdByUserId: input.createdByUserId,
      notes,
    },
  });

  if (input.associateLawyerUserId) {
    await scorpDb.commisPresence.create({
      data: {
        matterId: input.matterId,
        primaryPresenceId: primary.id,
        lawyerUserId: input.associateLawyerUserId,
        startedAt: input.startedAt,
        location,
        actComparution: false,
        pleaStatus: input.billing.pleaStatus,
        trialStatus: input.billing.trialStatus,
        createdByUserId: input.createdByUserId,
        notes: notes ? `Co-conseil · ${notes}` : "Co-conseil",
      },
    });
  }

  if (syncTimeline) {
    await syncComparutionEvent(input.matterId, input.startedAt, input.createdByUserId);
  }
  return "created";
}

export async function upsertCommisPresencesByMatterNumber(
  matterNumber: string,
  input: Omit<Parameters<typeof upsertCommisPresencesForMatter>[0], "matterId">,
): Promise<"created" | "updated" | "skipped" | "missing"> {
  const matter = await scorpDb.matter.findUnique({
    where: { number: matterNumber },
    select: { id: true },
  });
  if (!matter) return "missing";
  const result = await upsertCommisPresencesForMatter({ ...input, matterId: matter.id });
  return result;
}

/** Affectations dossier → lead + associé (si présent). */
export async function matterCommisLawyerIds(matterId: string): Promise<{
  leadLawyerUserId: string;
  associateLawyerUserId: string | null;
}> {
  const rows = await scorpDb.matterAssignment.findMany({
    where: { matterId },
    orderBy: { assignedAt: "asc" },
  });
  const lead = rows.find((r) => r.role === "LEAD") ?? rows[0];
  if (!lead) throw new Error(`aucune affectation: ${matterId}`);
  const associate =
    rows.find((r) => r.role === "ASSOCIATE" && r.userId !== lead.userId)?.userId ?? null;
  return { leadLawyerUserId: lead.userId, associateLawyerUserId: associate };
}

export const PLEA_CLOSED_BILLING: CommisPresenceBilling = {
  actComparution: true,
  pleaStatus: "YES",
  trialStatus: "NO",
};

export const PLEA_OPEN_BILLING: CommisPresenceBilling = {
  actComparution: true,
  pleaStatus: "PENDING",
  trialStatus: "PENDING",
};

export const GAV_POSTE_BILLING: CommisPresenceBilling = {
  actComparution: false,
  pleaStatus: "NO",
  trialStatus: "NO",
};