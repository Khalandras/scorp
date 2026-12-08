import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { ContractsNewButton } from "@/components/portal/contracts/ContractsNewButton";
import { InboxThreadPanel } from "@/components/portal/inbox/InboxThreadPanel";
import { OrgContractDossierWorkspace } from "@/components/portal/contracts/OrgContractDossierWorkspace";
import { OrgIdentityPanel } from "@/components/portal/contracts/OrgIdentityPanel";
import { InviteWelcomeBanner } from "@/components/portal/InviteWelcomeBanner";
import { OrgPatronInviteCard } from "@/components/portal/OrgPatronInviteCard";
import { requireContractsPortalUser } from "@/lib/contracts/session-guard";
import { isContractsStaff } from "@/lib/contracts/access";
import { canViewOrgContractDossier } from "@/lib/contracts/org-contract-dossier-access";
import { canEditEngagement, canGenerateEngagements } from "@/lib/engagements/engagement-access";
import { MatterListRow } from "@/components/portal/matters/MatterListRow";
import { buildMatterListWhere } from "@/lib/matter-list-query";
import { loadClientOrgContext } from "@/lib/org/client-org-context";
import { loadCompensationPoliciesFile } from "@/lib/contracts/content-loader";
import { listSectors } from "@/lib/contracts/grille";
import { hasMinRole } from "@/lib/session";
import { facadePortal, facadePortalContracts } from "@/content/facade";
import { OrgB2bPartnersPanel } from "@/components/portal/b2b/OrgB2bPartnersPanel";
import { scorpDb, SiteRole } from "@khalandras/db-scorp";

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
  const canGenerateMandats = canGenerateEngagements(user);
  const portalUsers = staff
    ? (
        await scorpDb.user.findMany({
          where: { siteRole: SiteRole.CLIENT, isBanned: false },
          include: { profile: true },
          take: 150,
          orderBy: { profile: { displayName: "asc" } },
        })
      ).map((u) => ({
        id: u.id,
        label: u.profile?.displayName ?? u.discordUsername,
      }))
    : [];

  const [contracts, engagements, b2bAgreements, matterWhere] = await Promise.all([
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
        updatedAt: true,
        authorOrg: { select: { displayName: true } },
        counterpartyOrg: { select: { displayName: true } },
      },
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
    <>
      <ContractsNewButton organizationId={orgId} label="Nouveau CDI" />
      {canGenerateMandats ? (
        <Link
          href={`/portal/tools/engagements?orgId=${encodeURIComponent(orgId)}&template=enterprise_mandate`}
          className="rounded border border-[var(--scorp-border)] px-3 py-1.5 text-xs text-white hover:border-[var(--scorp-gold)]"
        >
          + Mandat S·CORP
        </Link>
      ) : null}
      <Link
        href={`/portal/conventions/new?authorOrgId=${encodeURIComponent(orgId)}`}
        className="rounded border border-[var(--scorp-border)] px-3 py-1.5 text-xs text-[var(--scorp-gold)] hover:border-[var(--scorp-gold)]"
      >
        {facadePortalContracts.dossierInterOrgContract}
      </Link>
      {staff ? (
        <Link
          href={`/portal/matters/new?mode=standard&organizationId=${encodeURIComponent(orgId)}&title=${encodeURIComponent(`Affaire · ${org.displayName}`)}`}
          className="text-xs scorp-link self-center"
        >
          Nouvelle affaire structure
        </Link>
      ) : null}
    </>
  );

  const personnelPanel = (
    <div className="portal-card p-6 space-y-3">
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
    <div className="portal-card p-6 space-y-3">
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
      <Link
        href={`/portal/tools/contracts?tab=unassigned`}
        className="text-xs text-[var(--scorp-gold)] underline"
      >
        Nouveau mandat
      </Link>
    </div>
  );

  const partenairesPanel = (
    <OrgB2bPartnersPanel orgId={orgId} orgDisplayName={org.displayName} agreements={b2bAgreements} />
  );

  const affairesPanel = (
    <div className="portal-card p-6 space-y-3">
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
    <InboxThreadPanel organizationId={org.id} newThreadTitle={`Structure · ${org.displayName}`} />
  );

  const identityPanel = (
    <div className="space-y-4">
      <div className="portal-card p-6">
        <OrgIdentityPanel
          org={org}
          user={user}
          staff={staff}
          portalUsers={portalUsers}
          canDeleteOrg={hasMinRole(user.siteRole, SiteRole.MANAGER)}
          sectors={sectors}
          defaultPolicyBySector={defaultPolicyBySector}
        />
      </div>
    </div>
  );

  const orgLabel = org.legalName || org.displayName;

  return (
    <PortalPageFrame title={org.displayName} kicker="Dossier structure">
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
        />
      </Suspense>
    </PortalPageFrame>
  );
}