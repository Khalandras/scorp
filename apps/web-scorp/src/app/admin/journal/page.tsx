import type { AdminJournalRow } from "@/components/admin/AdminJournalTimeline";
import { AdminJournalTimeline } from "@/components/admin/AdminJournalTimeline";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { requireStaff } from "@/lib/session";
import { scorpDb } from "@khalandras/db-scorp";

export default async function AdminJournalPage() {
  await requireStaff();

  const logs = await scorpDb.moderationLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      actor: { include: { profile: true } },
    },
  });

  const rows: AdminJournalRow[] = logs.map((log) => ({
    id: log.id,
    action: log.action,
    createdAt: log.createdAt.toISOString(),
    actorName: log.actor.profile?.displayName ?? "Staff",
    actorDiscord: log.actor.discordUsername,
    targetUserId: log.targetUserId,
    payload: log.payload,
  }));

  return (
    <PortalPageFrame title="Journal de modération" kicker="Administration">
      <p className="text-sm text-[var(--scorp-muted)]">100 dernières entrées, filtres locaux.</p>
      <AdminJournalTimeline logs={rows} />
    </PortalPageFrame>
  );
}