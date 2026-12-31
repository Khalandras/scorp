import { EngagementsHub } from "@/components/portal/engagements/EngagementsHub";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { catalogForApi, suggestPackForSector } from "@/lib/contracts/engagements/engagement-registry";
import { canGenerateEngagements, canAccessEngagementTemplate } from "@/lib/engagements/engagement-access";
import { listEngagementOrganizations } from "@/lib/engagements/engagement-org-access";
import { requireUser, hasMinRole } from "@/lib/session";
import { facadePortalEngagements } from "@/content/facade";
import { scorpDb, SiteRole } from "@khalandras/db-scorp";
import { notFound } from "next/navigation";

export default async function EngagementsHubPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string; orgId?: string; matterId?: string; packId?: string }>;
}) {
  const { user } = await requireUser();
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT) && !user.khandralasModerator && !user.isCeo) {
    notFound();
  }

  const sp = await searchParams;
  const catalog = catalogForApi();
  const templates = catalog.templates.filter((t) => canAccessEngagementTemplate(user, t.id));
  const packs = catalog.packs;
  const orgs = await listEngagementOrganizations(user);

  const where = canGenerateEngagements(user) ? {} : { createdByUserId: user.id };
  const engagements = await scorpDb.clientEngagement.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: 50,
    select: {
      id: true,
      templateId: true,
      title: true,
      status: true,
      organizationId: true,
      updatedAt: true,
      organization: { select: { displayName: true } },
    },
  });

  return (
    <PortalPageFrame
      title={facadePortalEngagements.pageTitle}
      kicker={facadePortalEngagements.pageKicker}
      headingLayout="inline"
    >
      <p className="text-sm text-[var(--scorp-muted)]">{facadePortalEngagements.pageLead}</p>
      <div className="mt-6">
        <EngagementsHub
          orgs={orgs.map((o) => ({
            id: o.id,
            displayName: o.displayName,
            legalName: o.legalName,
            defaultSectorId: o.defaultSectorId,
          }))}
          packs={packs}
          suggestPackId={
            sp.orgId
              ? (() => {
                  const org = orgs.find((x) => x.id === sp.orgId);
                  return suggestPackForSector(org?.defaultSectorId)?.id ?? null;
                })()
              : null
          }
          templates={templates}
          engagements={engagements.map((e) => ({
            id: e.id,
            templateId: e.templateId,
            title: e.title,
            status: e.status,
            organizationId: e.organizationId,
            orgDisplayName: e.organization?.displayName ?? null,
            updatedAt: e.updatedAt.toISOString(),
          }))}
          initialOrgId={sp.orgId}
          initialTemplate={sp.template}
          initialMatterId={sp.matterId}
          initialPackId={sp.packId}
        />
      </div>
    </PortalPageFrame>
  );
}