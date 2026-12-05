import Link from "next/link";
import { InboxThreadDetail } from "@/components/portal/inbox/InboxThreadDetail";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { assertInboxThreadAccess } from "@/lib/inbox/inbox-access";
import { requireUser } from "@/lib/session";

export default async function PortalInboxThreadPage({
  params,
}: {
  params: Promise<{ threadId: string }>;
}) {
  const { user } = await requireUser();
  const { threadId } = await params;
  await assertInboxThreadAccess(user, threadId);

  return (
    <PortalPageFrame title="Fil de discussion" kicker="Boîte">
      <Link href="/portal/inbox" className="scorp-link mb-6 inline-block text-sm">
        Retour à la boîte
      </Link>
      <InboxThreadDetail threadId={threadId} />
    </PortalPageFrame>
  );
}