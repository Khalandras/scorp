import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { OrgDocumentCreateChooser } from "@/components/portal/contracts/OrgDocumentCreateChooser";
import { InboxThreadPanel } from "@/components/portal/inbox/InboxThreadPanel";
import { OrgContractDossierWorkspace } from "@/components/portal/contracts/OrgContractDossierWorkspace";
import { OrgIdentityPanel } from "@/components/portal/contracts/OrgIdentityPanel";
import { EmployerOrgIbanWarning } from "@/components/portal/contracts/EmployerOrgIbanWarning";
import { InviteWelcomeBanner } from "@/components/portal/InviteWelcomeBanner";
import { OrgPatronInviteCard } from "@/components/portal/OrgPatronInviteCard";
import { requireContractsPortalUser } from "@/lib/contracts/session-guard";
import { isContractsStaff } from "@/lib/contracts/access";
import { canViewOrgContractDossier } from "@/lib/contracts/org-contract-dossier-access";
import { canEditEngagement, canGenerateEngagements } from "@/lib/engagements/engagement-access";
import { MatterListRow } from "@/components/portal/matters/MatterListRow";
import { buildMatterListWhere } from "@/lib/matter-list-query";
import { loadClientOrgContext, membershipForOrg } from "@/lib/org/client-org-context";
import { hasOrgGrant } from "@/lib/org/grants";
import { loadCompensationPoliciesFile } from "@/lib/contracts/content-loader";
import { listSectors } from "@/lib/contracts/grille";
import { hasMinRole } from "@/lib/session";
import { facadePortal, facadePortalContracts, facadePortalNav } from "@/content/facade";
import { OrgB2bPartnersPanel } from "@/components/portal/b2b/OrgB2bPartnersPanel";
import { canEditEmployerOrg } from "@/lib/contracts/org-access";
import { canManageOrgGovernance } from "@/lib/portal/org-governance-auth";
import { CrmActivityFeed } from "@/components/portal/crm/CrmActivityFeed";
import { QuickInteractionBar } from "@/components/portal/crm/QuickInteractionBar";
import { listCrmInteractionLogs } from "@/lib/portal/crm-interactions";
import { CrmInteractionKind, scorpDb, SiteRole } from "@khalandras/db-scorp";

export default async function OrgContractDossierPage({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { user } = await requireContractsPortalUser();
  const { orgId } = await params;

  const org = await scorpDb.employerOrganization.findFirst({
    where: { id: orgId, status: "ACTIVE" },
  });
  if (!org) notFound();

  const ctx = await loadClientOrgContext(user.id);
  if (!(await canViewOrgContractDossier(user, org, ctx))) notFound();

  const staff = isContractsStaff(user);
  const crmLogs = staff
    ? await listCrmInteractionLogs({ organizationId: orgId, take: 12 })
    : [];
  const crmLogRows = crmLogs.map((l) => ({
    id: l.id,
    kind: l.kind,
    summary: l.summary,
    createdAt: l.createdAt.toISOString(),
    authorName: l.author.profile?.displayName ?? l.author.discordUsername ?? "Cabinet",
  }));
  const canGenerateMandats = canGenerateEngagements(user);
  const membership = membershipForOrg(ctx, orgId);
  const editableOrg = canEditEmployerOrg(user, org, ctx);
  const showGovernance = await canManageOrgGovernance(user, orgId);
  const canWriteContracts =
    staff || (membership && hasOrgGrant(membership.grants, "contracts:write_org"));
  const canFinalizeContracts =
    staff || (membership && hasOrgGrant(membership.grants, "contracts:finalize_org"));

  const [contracts, engagements, b2bAgreements, approvedOfferingCount, matterWhere] = await Promise.all([
    scorpDb.employmentContract.findMany({
      where: { employerOrganizationId: orgId },
      orderBy: { updatedAt: "desc" },
      take: 50,
    }),
    scorpDb.clientEngagement.findMany({
      where: { organizationId: orgId },
      orderBy: { updatedAt: "desc" },
      take: 50,
      select: {
        id: true,
        title: true,
        status: true,
        templateId: true,
        updatedAt: true,
        createdByUserId: true,
      },
    }),
    scorpDb.interOrgAgreement.findMany({
      where: { OR: [{ authorOrgId: orgId }, { counterpartyOrgId: orgId }] },
      orderBy: { updatedAt: "desc" },
      take: 30,
      select: {
        id: true,
        title: true,
        status: true,
        reference: true,
        authorOrgId: true,
        counterpartyOrgId: true,
        counterpartySharedAt: true,
        updatedAt: true,
        authorOrg: { select: { displayName: true } },
        counterpartyOrg: { select: { displayName: true } },
      },
    }),
    scorpDb.orgServiceOffering.count({
      where: { employerOrganizationId: orgId, approvalStatus: "APPROVED" },
    }),
    buildMatterListWhere(user, { orgDossier: orgId }, ctx),
  ]);

  const matters = await scorpDb.matter.findMany({
    where: matterWhere,
    orderBy: { updatedAt: "desc" },
    take: 40,
    include: {
      clientRecord: { select: { displayName: true } },
      assignments: {
        select: {
          role: true,
          user: { select: { discordUsername: true, profile: { select: { displayName: true } } } },
        },
      },
    },
  });

  const visibleEngagements = engagements.filter((r) => canEditEngagement(user, r));
  const sectors = listSectors().map((s) => ({ id: s.id, labelFr: s.labelFr }));
  const defaultPolicyBySector = loadCompensationPoliciesFile().defaultPolicyBySector;

  const actions = (
    <div className="flex flex-wrap items-center gap-2">
      <OrgDocumentCreateChooser
        orgId={orgId}
        canCdi={Boolean(canWriteContracts)}
        canMandat={Boolean(canGenerateMandats && canFinalizeContracts)}
        canB2b={Boolean(canFinalizeContracts)}
      />
      {staff ? (
        <Link
          href={`/portal/matters/new?mode=standard&organizationId=${encodeURIComponent(orgId)}&title=${encodeURIComponent(`Affaire · ${org.displayName}`)}`}
          className="scorp-link text-xs"
        >
          Nouvelle affaire structure
        </Link>
      ) : null}
    </div>
  );

  const personnelPanel = (
    <div className="portal-card p-4 space-y-3">
      <h2 className="text-sm font-medium text-white">Contrats de travail</h2>
      {contracts.length === 0 ? (
        <p className="text-sm text-[var(--scorp-muted)]">Aucun CDI pour cette structure.</p>
      ) : (
        <ul className="divide-y divide-white/10 text-sm">
          {contracts.map((c) => (
            <li key={c.id} className="py-2 flex flex-wrap justify-between gap-2">
              <Link href={`/portal/tools/contracts/${c.id}`} className="scorp-link">
                {c.employeeDisplayName || "Sans nom"}
              </Link>
              <span className="text-xs text-[var(--scorp-muted)]">
                {c.status} · {c.updatedAt.toLocaleDateString("fr-FR")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  const cabinetMandatesPanel = (
    <div className="portal-card p-4 space-y-3">
      <h2 className="text-sm font-medium text-white">Mandats cabinet</h2>
      {visibleEngagements.length === 0 ? (
        <p className="text-sm text-[var(--scorp-muted)]">Aucun mandat.</p>
      ) : (
        <ul className="divide-y divide-[var(--scorp-border)] text-sm">
          {visibleEngagements.map((e) => (
            <li key={e.id} className="py-2">
              <Link
                href={`/portal/tools/engagements/${e.id}`}
                className="flex flex-wrap justify-between gap-2 text-white hover:underline"
              >
                <span>{e.title}</span>
                <span className="text-xs text-[var(--scorp-muted)]">
                  {e.status} · {new Date(e.updatedAt).toLocaleDateString("fr-FR")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {canFinalizeContracts ? (
        <Link
          href={`/portal/tools/contracts?tab=unassigned`}
          className="text-xs text-[var(--scorp-gold)] underline"
        >
          Nouveau mandat
        </Link>
      ) : null}
    </div>
  );

  const partnershipCrmLogs =
    staff || membership
      ? (
          await listCrmInteractionLogs({ organizationId: orgId, take: 16 })
        )
          .filter(
            (l) => l.kind === CrmInteractionKind.SYSTEM && l.summary.includes("/portal/conventions/"),
          )
          .slice(0, 8)
          .map((l) => ({
            id: l.id,
            summary: l.summary,
            createdAt: l.createdAt.toISOString(),
          }))
      : [];

  const partenairesPanel = (
    <OrgB2bPartnersPanel
      orgId={orgId}
      orgDisplayName={org.displayName}
      agreements={b2bAgreements}
      approvedOfferingCount={approvedOfferingCount}
      partnershipActivityLogs={partnershipCrmLogs}
    />
  );

  const affairesPanel = (
    <div className="portal-card p-4 space-y-3">
      <h2 className="text-sm font-medium text-white">Affaires au nom de la structure</h2>
      {matters.length === 0 ? (
        <p className="text-sm text-[var(--scorp-muted)]">Aucune affaire ouverte.</p>
      ) : (
        <ul className="space-y-3">
          {matters.map((m) => (
            <MatterListRow key={m.id} matter={m} organizationDisplayName={org.displayName} />
          ))}
        </ul>
      )}
      <Link
        href={`/portal/matters?scope=org&orgId=${encodeURIComponent(orgId)}`}
        className="text-xs scorp-link"
      >
        Voir tous les dossiers
      </Link>
    </div>
  );

  const echangesPanel = (
    <div className="space-y-4">
      {staff ? (
        <div className="portal-card p-4">
          <h2 className="text-sm font-medium text-white">Chronologie CRM</h2>
          <div className="mt-3">
            <CrmActivityFeed logs={crmLogRows} />
          </div>
        </div>
      ) : null}
      <InboxThreadPanel organizationId={org.id} newThreadTitle={`Structure · ${org.displayName}`} />
    </div>
  );

  const interactionBar =
    staff ? (
      <QuickInteractionBar organizationId={org.id} initialLogs={crmLogRows} />
    ) : null;

  const identityPanel = (
    <div className="space-y-4">
      <EmployerOrgIbanWarning show={editableOrg && !org.ibanPro} />
      <div className="portal-card p-4">
        <OrgIdentityPanel
          org={org}
          user={user}
          staff={staff}
          editable={editableOrg}
          showGovernance={showGovernance}
          canDeleteOrg={hasMinRole(user.siteRole, SiteRole.MANAGER)}
          sectors={sectors}
          defaultPolicyBySector={defaultPolicyBySector}
        />
      </div>
    </div>
  );

  const orgLabel = org.legalName || org.displayName;

  return (
    <PortalPageFrame title={org.displayName} kicker="Dossier structure" subtitle={org.legalName}>
      <Suspense fallback={null}>
        <InviteWelcomeBanner
          welcomeKey="dirigeant"
          message={facadePortal.patronWelcome(orgLabel)}
          dismissLabel={facadePortal.patronWelcomeDismiss}
        />
      </Suspense>
      {staff && !org.ownerUserId ? (
        <OrgPatronInviteCard employerOrgId={orgId} orgDisplayName={orgLabel} />
      ) : null}
      <Suspense fallback={<p className="text-sm text-[var(--scorp-muted)]">Chargement…</p>}>
        <OrgContractDossierWorkspace
          orgId={org.id}
          displayName={org.displayName}
          legalName={org.legalName}
          clientRecordId={org.clientRecordId}
          actions={actions}
          identity={identityPanel}
          personnel={personnelPanel}
          cabinetMandatesPanel={cabinetMandatesPanel}
          partenairesPanel={partenairesPanel}
          affaires={affairesPanel}
          echanges={echangesPanel}
          interactionBar={interactionBar}
          hubBackLabel={
            staff ? facadePortalNav.structureHubStaff : facadePortalNav.structureHub
          }
        />
      </Suspense>
    </PortalPageFrame>
  );
}