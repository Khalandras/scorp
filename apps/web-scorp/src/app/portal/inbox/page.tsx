import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { InboxThreadsList } from "@/components/portal/inbox/InboxThreadsList";
import { inboxListWhere } from "@/lib/inbox/inbox-access";
import { requireUser } from "@/lib/session";
import { hasMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";
export default async function PortalInboxPage() {
  const { user } = await requireUser();
  const staff = hasMinRole(user.siteRole, SiteRole.ASSISTANT);

  const where = await inboxListWhere(user);
  const threads = await scorpDb.inboxThread.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: 60,
    select: {
      id: true,
      title: true,
      status: true,
      source: true,
      updatedAt: true,
      publicSenderName: true,
    },
  });

  return (
    <PortalPageFrame
      title={staff ? "Boîte de réception" : "Mes échanges"}
      kicker={staff ? "Cabinet" : "Contact"}
      headingLayout="inline"
    >
      {staff ? (
        <p className="mb-6 max-w-2xl text-sm text-[var(--scorp-muted)]">
          Messages du formulaire vitrine et échanges portail. Assignez et répondez depuis le détail du fil.
        </p>
      ) : null}
      <InboxThreadsList
        initialThreads={threads.map((t) => ({
          ...t,
          updatedAt: t.updatedAt.toISOString(),
        }))}
      />
    </PortalPageFrame>
  );
}