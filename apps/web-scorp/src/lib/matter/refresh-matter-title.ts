import { scorpDb } from "@khalandras/db-scorp";
import { buildMatterTitle } from "@/lib/matter/build-matter-title";

export async function refreshMatterTitleIfAuto(matterId: string): Promise<string | null> {
  const matter = await scorpDb.matter.findUnique({
    where: { id: matterId },
    select: {
      id: true,
      titleLocked: true,
      origin: true,
      type: true,
      procedureHint: true,
      factsAt: true,
      openedAt: true,
      clientRecord: { select: { displayName: true } },
      pins: {
        include: { legalArticle: { select: { title: true } } },
        orderBy: { legalArticleId: "asc" },
      },
      reports: { orderBy: { createdAt: "asc" }, take: 1, select: { title: true } },
      commisPresences: { orderBy: { startedAt: "asc" }, take: 1, select: { startedAt: true } },
    },
  });
  if (!matter || matter.titleLocked) return null;

  const title = buildMatterTitle({
    origin: matter.origin,
    type: matter.type,
    clientName: matter.clientRecord?.displayName ?? null,
    procedureHint: matter.procedureHint,
    pinLabels: matter.pins.map((p) => p.legalArticle.title),
    reportTitle: matter.reports[0]?.title ?? null,
    factsAt: matter.factsAt,
    openedAt: matter.openedAt,
    firstPresenceAt: matter.commisPresences[0]?.startedAt ?? null,
  });

  await scorpDb.matter.update({ where: { id: matterId }, data: { title } });
  return title;
}