import { MatterOrigin, type Prisma, scorpDb } from "@khalandras/db-scorp";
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
    include: {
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
      breakdown,
      hasPending: row.pleaStatus === "PENDING" || row.trialStatus === "PENDING",
    };
  });
}

// Evol. prévue : bordereau limité aux affaires CLOSED, semaine calée sur matter.closedAt
// (pas startedAt des présences sur dossiers encore OPEN).

export async function fetchCommisBordereauRows(
  weekStart: string,
  bareme: CommisBaremeAmounts = defaultCommisBaremeAmounts(),
) {
  const { gte, lt } = commisWeekRangeUtc(weekStart);
  const rows = await scorpDb.commisPresence.findMany({
    where: {
      startedAt: { gte, lt },
      matter: { origin: MatterOrigin.COMMIS_OFFICE },
    },
    include: commisBordereauInclude,
    orderBy: { startedAt: "asc" },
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
  const gte = commisWeekRangeUtc(weekFrom).gte;
  const lt = commisWeekRangeUtc(weekTo).lt;
  const rows = await scorpDb.commisPresence.findMany({
    where: {
      startedAt: { gte, lt },
      matter: { origin: MatterOrigin.COMMIS_OFFICE },
    },
    include: commisBordereauInclude,
    orderBy: { startedAt: "asc" },
  });
  return mapCommisBordereauRows(rows, bareme);
}

export function groupBordereauRowsByWeek<T extends { startedAt: Date }>(
  rows: T[],
): { weekStart: string; rows: T[] }[] {
  const buckets = new Map<string, T[]>();
  for (const row of rows) {
    const monday = mondayOfWeekParis(row.startedAt);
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
  const oldest = await scorpDb.commisPresence.findFirst({
    where: {
      matter: { origin: MatterOrigin.COMMIS_OFFICE },
      startedAt: { gte: commisWeekRangeUtc(addCalendarDaysIso(weekTo, -7 * 52)).gte },
    },
    orderBy: { startedAt: "asc" },
    select: { startedAt: true },
  });
  const weekFrom = oldest ? mondayOfWeekParis(oldest.startedAt) : weekTo;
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