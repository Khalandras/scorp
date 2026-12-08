import { AdminNav } from "@/components/admin/AdminNav";
import { EngagementsHub } from "@/components/portal/engagements/EngagementsHub";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { catalogForApi } from "@/lib/contracts/engagements/engagement-registry";
import { canGenerateAdminMandates } from "@/lib/admin/mandate-access";
import { canAccessEngagementTemplate, canGenerateEngagements } from "@/lib/engagements/engagement-access";
import { listEngagementOrganizations } from "@/lib/engagements/engagement-org-access";
import { requireStaff, hasMinRole } from "@/lib/session";
import { scorpDb, SiteRole } from "@khalandras/db-scorp";

export default async function AdminDocumentsPage() {
  const { user } = await requireStaff();
  const canGenerate = canGenerateAdminMandates(user);

  const catalog = catalogForApi();
  const templates = catalog.templates.filter((t) => canAccessEngagementTemplate(user, t.id));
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
    <PortalPageFrame title="Documents juridiques" kicker="Administration">
      <AdminNav />
      {canGenerate || hasMinRole(user.siteRole, SiteRole.ASSISTANT) ? (
        <>
        <p className="mb-4 text-sm text-[var(--scorp-muted)]">
          Pour retrouver l&apos;historique des révisions JPEG, créez depuis le dossier entreprise
          (Mandats clients → dossier ou À classer). L&apos;atelier ci-dessous sert aux brouillons et nouveaux modèles.
        </p>
        <EngagementsHub
          orgs={orgs.map((o) => ({
            id: o.id,
            displayName: o.displayName,
            legalName: o.legalName,
            defaultSectorId: o.defaultSectorId,
          }))}
          packs={catalog.packs}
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
        />
        </>
      ) : (
        <p className="text-sm text-[var(--scorp-muted)]">
          Génération réservée aux MANAGER+ et à l&apos;administration modérateur.
        </p>
      )}
    </PortalPageFrame>
  );
}