import { MatterOrigin, MatterStatus, type Prisma, scorpDb } from "@khalandras/db-scorp";
import {
  aggregateCommisBordereauActs,
  commisBordereauActsCabinetTotal,
  type BordereauActRow,
} from "@/lib/commis/aggregate-commis-bordereau";
import { commisPresenceLineBreakdown } from "@/lib/commis/commis-billing";
import {
  defaultCommisBaremeAmounts,
  type CommisBaremeAmounts,
} from "@/lib/commis/commis-bareme";
import {
  commisWeekRangeUtc,
  mondayOfWeekParis,
  parseWeekStart,
  addCalendarDaysIso,
} from "@/lib/commis/commis-week";

export const commisBordereauInclude = {
  lawyerUser: { include: { profile: true } },
  matter: {
    select: {
      id: true,
      number: true,
      title: true,
      clientRecordId: true,
      closedAt: true,
      clientRecord: true,
    },
  },
} satisfies Prisma.CommisPresenceInclude;

export type CommisBordereauRow = Awaited<ReturnType<typeof mapCommisBordereauRows>>[number];

function mapCommisBordereauRows(
  rows: Prisma.CommisPresenceGetPayload<{ include: typeof commisBordereauInclude }>[],
  bareme: CommisBaremeAmounts,
) {
  return rows.map((row) => {
    const breakdown = commisPresenceLineBreakdown(
      {
        actComparution: row.actComparution,
        pleaStatus: row.pleaStatus,
        trialStatus: row.trialStatus,
      },
      bareme,
    );
    const lawyerName =
      row.lawyerUser.profile?.displayName ?? row.lawyerUser.discordUsername ?? row.lawyerUserId;
    const clientName = row.matter.clientRecord?.displayName ?? "—";
    const matterClosedAt = row.matter.closedAt;
    if (!matterClosedAt) {
      throw new Error(`Matter ${row.matter.id} CLOSED sans closedAt`);
    }
    return {
      id: row.id,
      primaryPresenceId: row.primaryPresenceId,
      startedAt: row.startedAt,
      endedAt: row.endedAt,
      location: row.location,
      unitOrAgency: row.unitOrAgency,
      agentPresent: row.agentPresent,
      actComparution: row.actComparution,
      pleaStatus: row.pleaStatus,
      trialStatus: row.trialStatus,
      lawyerName,
      clientName,
      clientRecordId: row.matter.clientRecordId,
      matterNumber: row.matter.number,
      matterId: row.matter.id,
      matterTitle: row.matter.title,
      matterClosedAt,
      breakdown,
      hasPending: row.pleaStatus === "PENDING" || row.trialStatus === "PENDING",
    };
  });
}

/** Affaires commis clôturées dans la semaine : toutes les présences du dossier y figurent. */
export function commisBordereauPresenceWhereForWeek(weekStart: string): Prisma.CommisPresenceWhereInput {
  const { gte, lt } = commisWeekRangeUtc(weekStart);
  return {
    matter: {
      origin: MatterOrigin.COMMIS_OFFICE,
      status: MatterStatus.CLOSED,
      closedAt: { gte, lt },
    },
  };
}

export function commisBordereauPresenceWhereForRange(
  weekFrom: string,
  weekTo: string,
): Prisma.CommisPresenceWhereInput {
  const gte = commisWeekRangeUtc(weekFrom).gte;
  const lt = commisWeekRangeUtc(weekTo).lt;
  return {
    matter: {
      origin: MatterOrigin.COMMIS_OFFICE,
      status: MatterStatus.CLOSED,
      closedAt: { gte, lt },
    },
  };
}

export async function fetchCommisBordereauRows(
  weekStart: string,
  bareme: CommisBaremeAmounts = defaultCommisBaremeAmounts(),
) {
  const rows = await scorpDb.commisPresence.findMany({
    where: commisBordereauPresenceWhereForWeek(weekStart),
    include: commisBordereauInclude,
    orderBy: [{ matter: { closedAt: "asc" } }, { startedAt: "asc" }],
  });
  return mapCommisBordereauRows(rows, bareme);
}

export async function fetchCommisBordereauRowsForRange(
  weekFrom: string,
  weekTo: string,
  bareme: CommisBaremeAmounts = defaultCommisBaremeAmounts(),
) {
  const from = parseWeekStart(weekFrom);
  const to = parseWeekStart(weekTo);
  if (!from || !to) return [];
  const rows = await scorpDb.commisPresence.findMany({
    where: commisBordereauPresenceWhereForRange(weekFrom, weekTo),
    include: commisBordereauInclude,
    orderBy: [{ matter: { closedAt: "asc" } }, { startedAt: "asc" }],
  });
  return mapCommisBordereauRows(rows, bareme);
}

export function groupBordereauRowsByWeek<T extends { startedAt: Date; matterClosedAt?: Date }>(
  rows: T[],
): { weekStart: string; rows: T[] }[] {
  const buckets = new Map<string, T[]>();
  for (const row of rows) {
    const anchor = row.matterClosedAt ?? row.startedAt;
    const monday = mondayOfWeekParis(anchor);
    const list = buckets.get(monday) ?? [];
    list.push(row);
    buckets.set(monday, list);
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([weekStart, weekRows]) => ({ weekStart, rows: weekRows }));
}

export async function computeCommisCatchUpWeekRange(): Promise<{ weekFrom: string; weekTo: string }> {
  const weekTo = mondayOfWeekParis(new Date());
  const oldest = await scorpDb.matter.findFirst({
    where: {
      origin: MatterOrigin.COMMIS_OFFICE,
      status: MatterStatus.CLOSED,
      closedAt: {
        not: null,
        gte: commisWeekRangeUtc(addCalendarDaysIso(weekTo, -7 * 52)).gte,
      },
      commisPresences: { some: {} },
    },
    orderBy: { closedAt: "asc" },
    select: { closedAt: true },
  });
  const weekFrom = oldest?.closedAt ? mondayOfWeekParis(oldest.closedAt) : weekTo;
  return { weekFrom, weekTo };
}

export function commisBordereauCabinetTotal(
  rows: CommisBordereauRow[],
  bareme?: CommisBaremeAmounts,
): number {
  return commisBordereauActsCabinetTotal(aggregateCommisBordereauActs(rows, bareme));
}

export async function fetchCommisBordereauActs(
  weekStart: string,
  bareme?: CommisBaremeAmounts,
): Promise<BordereauActRow[]> {
  return aggregateCommisBordereauActs(await fetchCommisBordereauRows(weekStart, bareme), bareme);
}

export async function fetchCommisBordereauActsForRange(
  weekFrom: string,
  weekTo: string,
  bareme?: CommisBaremeAmounts,
): Promise<BordereauActRow[]> {
  return aggregateCommisBordereauActs(
    await fetchCommisBordereauRowsForRange(weekFrom, weekTo, bareme),
    bareme,
  );
}

export { type BordereauActRow } from "@/lib/commis/aggregate-commis-bordereau";