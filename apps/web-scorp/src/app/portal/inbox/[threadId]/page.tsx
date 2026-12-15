import Link from "next/link";
import { notFound } from "next/navigation";
import { InboxThreadDetail } from "@/components/portal/inbox/InboxThreadDetail";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { assertInboxThreadAccess } from "@/lib/inbox/inbox-access";
import { requireUser } from "@/lib/session";
import { scorpDb } from "@khalandras/db-scorp";

export default async function PortalInboxThreadPage({
  params,
}: {
  params: Promise<{ threadId: string }>;
}) {
  const { user } = await requireUser();
  const { threadId } = await params;
  await assertInboxThreadAccess(user, threadId);

  const thread = await scorpDb.inboxThread.findUnique({
    where: { id: threadId },
    select: { title: true },
  });
  if (!thread) notFound();

  return (
    <PortalPageFrame title={thread.title} kicker="Boîte">
      <Link href="/portal/inbox" className="scorp-link mb-6 inline-block text-sm">
        Retour à la boîte
      </Link>
      <InboxThreadDetail threadId={threadId} />
    </PortalPageFrame>
  );
}