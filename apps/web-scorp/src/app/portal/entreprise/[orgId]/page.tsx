import Link from "next/link";
import { notFound } from "next/navigation";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { buildMatterListWhere } from "@/lib/matter-list-query";
import { canReadOrgMatters } from "@/lib/matter-scope";
import { loadClientOrgContext, membershipForOrg } from "@/lib/org/client-org-context";
import { hasOrgGrant } from "@/lib/org/grants";
import { InboxThreadPanel } from "@/components/portal/inbox/InboxThreadPanel";
import { OrgEngagementsSection } from "@/components/portal/engagements/OrgEngagementsSection";
import { OrgPendingClaimsPanel } from "@/components/portal/entreprise/OrgPendingClaimsPanel";
import { OrgGovernancePanel } from "@/components/portal/contracts/OrgGovernancePanel";
import { OrgAccessRoleBanner } from "@/components/portal/entreprise/OrgAccessRoleBanner";
import { VaultDrawer } from "@/components/portal/VaultDrawer";
import { RelationMapPanel } from "@/components/portal/RelationMapPanel";
import { facadePortalContracts } from "@/content/facade";
import { hasMinRole, requireUser } from "@/lib/session";
import { MatterStatus, SiteRole, scorpDb } from "@khalandras/db-scorp";

export default async function EntreprisePortalPage({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { user } = await requireUser();
  const { orgId } = await params;
  const ctx = await loadClientOrgContext(user.id);
  const membership = membershipForOrg(ctx, orgId);
  const canManage = membership && hasOrgGrant(membership.grants, "org:manage_members");

  const org = await scorpDb.employerOrganization.findFirst({
    where: { id: orgId, status: "ACTIVE" },
    include: {
      members: {
        include: {
          user: { select: { discordUsername: true, profile: { select: { displayName: true } } } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!org || (!canManage && !membership)) notFound();

  const canOrgMatters = membership && canReadOrgMatters(membership.grants);
  let orgOpen = 0;
  if (canOrgMatters) {
    const where = buildMatterListWhere(
      user,
      { scope: "org", orgId },
      ctx,
    );
    orgOpen = await scorpDb.matter.count({
      where: { AND: [where, { status: MatterStatus.OPEN }] },
    });
  }

  const staff = hasMinRole(user.siteRole, SiteRole.ASSISTANT);

  return (
    <PortalPageFrame title={org.displayName} kicker="Entreprise cliente">
      <p className="text-sm text-[var(--scorp-muted)]">
        {org.legalName} · {org.representativeName}
      </p>
      {membership ? (
        <OrgAccessRoleBanner
          orgRole={membership.orgRole}
          status={membership.status}
          userId={user.id}
          ownerUserId={org.ownerUserId}
        />
      ) : null}
      {canManage ? <OrgPendingClaimsPanel orgId={orgId} /> : null}
      {staff ? (
        <Link
          href={`/portal/tools/contracts/org/${encodeURIComponent(orgId)}`}
          className="mt-4 inline-block text-sm scorp-link"
        >
          {facadePortalContracts.enterpriseDossierLink}
        </Link>
      ) : null}
      {canOrgMatters ? (
        <section className="portal-card portal-card--holo mt-8 p-6">
          <h2 className="font-display text-lg text-white">Dossiers de la structure</h2>
          <p className="mt-2 text-sm text-[var(--scorp-muted)]">
            Affaires au nom de l&apos;entreprise (hors contrats de travail).
          </p>
          <p className="mt-3 text-sm text-[var(--scorp-gold)]">
            {orgOpen} affaire{orgOpen === 1 ? "" : "s"} ouverte{orgOpen === 1 ? "" : "s"}
          </p>
          <Link
            href={`/portal/matters?scope=org&orgId=${encodeURIComponent(orgId)}`}
            className="scorp-btn-primary scorp-focus-ring mt-4 inline-flex text-sm"
          >
            Voir les dossiers
          </Link>
        </section>
      ) : null}
      {hasMinRole(user.siteRole, SiteRole.ASSISTANT) ||
      (membership && hasOrgGrant(membership.grants, "contracts:read_org")) ? (
        <div className="mt-8">
          <OrgEngagementsSection
            organizationId={orgId}
            user={user}
            displayName={org.displayName}
            readOnly={
              membership
                ? !hasOrgGrant(membership.grants, "contracts:finalize_org") && !staff
                : false
            }
          />
        </div>
      ) : null}
      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <VaultDrawer parentType="ORG" parentId={orgId} />
        {org.clientRecordId ? <RelationMapPanel clientRecordId={org.clientRecordId} /> : null}
      </div>

      <div className="mt-8">
        <InboxThreadPanel organizationId={orgId} newThreadTitle={`Structure · ${org.displayName}`} />
      </div>

      <section className="portal-card mt-8 p-6">
        <h2 className="font-display text-lg text-white">Membres</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {org.members.map((m) => (
            <li key={m.id} className="flex flex-wrap justify-between gap-2 border-b border-white/5 py-2">
              <span>{m.user.profile?.displayName ?? m.user.discordUsername}</span>
              <span className="text-[var(--scorp-muted)]">
                {m.orgRole} · {m.status}
              </span>
            </li>
          ))}
        </ul>
        {canManage ? (
          <OrgGovernancePanel
            orgId={orgId}
            orgDisplayName={org.displayName}
            ownerUserId={org.ownerUserId}
          />
        ) : null}
      </section>
    </PortalPageFrame>
  );
}