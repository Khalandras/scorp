import { AccountClaimsReviewList } from "@/components/portal/reviews/AccountClaimsReviewList";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { canReviewAccountClaims } from "@/lib/portal/claim-review-access";
import { requireUser } from "@/lib/session";
import { AccountClaimStatus, scorpDb } from "@khalandras/db-scorp";
import { notFound } from "next/navigation";

export default async function AccountClaimsReviewPage() {
  const { user } = await requireUser();
  if (!canReviewAccountClaims(user)) notFound();

  const rows = await scorpDb.accountClaimRequest.findMany({
    where: { status: AccountClaimStatus.PENDING },
    orderBy: { createdAt: "asc" },
    take: 50,
    include: {
      requester: { include: { profile: true } },
      clientRecord: { select: { displayName: true } },
      employerOrg: { select: { displayName: true, legalName: true } },
    },
  });

  return (
    <PortalPageFrame title="Accréditations à valider" kicker="Cabinet">
      <AccountClaimsReviewList initialRows={rows} />
    </PortalPageFrame>
  );
}