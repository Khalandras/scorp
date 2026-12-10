import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { StructuresSelfServiceAckList } from "@/components/portal/reviews/StructuresSelfServiceAckList";
import { canReviewAccountClaimsAsCabinet } from "@/lib/portal/claim-review-access";
import { requireUser } from "@/lib/session";
import { scorpDb } from "@khalandras/db-scorp";
import { redirect } from "next/navigation";

export default async function StructuresSelfServiceReviewPage() {
  const { user } = await requireUser();
  if (!canReviewAccountClaimsAsCabinet(user)) {
    redirect("/portal");
  }

  const logs = await scorpDb.moderationLog.findMany({
    where: { action: "employer_org_self_created", acknowledgedAt: null },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const orgIds = logs
    .map((l) => {
      const p = l.payload as { organizationId?: string } | null;
      return p?.organizationId ?? null;
    })
    .filter((id): id is string => Boolean(id));

  const orgs =
    orgIds.length > 0
      ? await scorpDb.employerOrganization.findMany({
          where: { id: { in: orgIds } },
          select: { id: true, displayName: true },
        })
      : [];
  const orgNames = new Map(orgs.map((o) => [o.id, o.displayName]));

  const rows = logs.map((l) => {
    const p = l.payload as { organizationId?: string } | null;
    const organizationId = p?.organizationId ?? null;
    return {
      id: l.id,
      createdAt: l.createdAt.toISOString(),
      organizationId,
      orgName: organizationId ? orgNames.get(organizationId) ?? null : null,
    };
  });

  return (
    <PortalPageFrame title="Structures auto-enregistrées" kicker="Revue cabinet">
      <StructuresSelfServiceAckList rows={rows} />
    </PortalPageFrame>
  );
}