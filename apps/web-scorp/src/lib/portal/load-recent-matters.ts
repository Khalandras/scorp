import { loadClientOrgContext } from "@/lib/org/client-org-context";
import { matterReferenceDate } from "@/lib/matter/matter-reference-date";
import { buildMatterListWhere, matterListOrderBy } from "@/lib/matter-list-query";
import type { MatterAccessUser } from "@/lib/matter-access";
import { scorpDb, type MatterStatus } from "@khalandras/db-scorp";

export type RecentMatter = {
  id: string;
  number: string;
  title: string;
  status: MatterStatus;
  clientName: string | null;
  referenceAt: Date;
};

/** Derniers dossiers visibles par l'utilisateur : mêmes droits et même chronologie que la liste des affaires. */
export async function loadRecentMatters(user: MatterAccessUser, count = 4): Promise<RecentMatter[]> {
  const orgContext = await loadClientOrgContext(user.id);
  const rows = await scorpDb.matter.findMany({
    where: buildMatterListWhere(user, {}, orgContext),
    orderBy: matterListOrderBy("opened"),
    take: 50,
    select: {
      id: true,
      number: true,
      title: true,
      status: true,
      origin: true,
      factsAt: true,
      openedAt: true,
      clientRecord: { select: { displayName: true } },
      commisPresences: { orderBy: { startedAt: "asc" }, take: 1, select: { startedAt: true } },
    },
  });

  return rows
    .map((m) => ({
      id: m.id,
      number: m.number,
      title: m.title,
      status: m.status,
      clientName: m.clientRecord?.displayName ?? null,
      referenceAt: matterReferenceDate({
        origin: m.origin,
        factsAt: m.factsAt,
        openedAt: m.openedAt,
        firstCommisPresenceAt: m.commisPresences[0]?.startedAt ?? null,
      }),
    }))
    .sort((a, b) => b.referenceAt.getTime() - a.referenceAt.getTime())
    .slice(0, count);
}
