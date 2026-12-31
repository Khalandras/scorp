import Link from "next/link";
import { Suspense } from "react";
import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import { requireContractsPortalUser } from "@/lib/contracts/session-guard";
import { isContractsStaff } from "@/lib/contracts/access";
import { facadePortalContracts } from "@/content/facade";
import {
  canCreateEmployerOrgOnPortal,
  hasEmployerPortalAccess,
  listAccessibleEmployerOrganizations,
} from "@/lib/portal-employer-access";
import { redirect } from "next/navigation";
import { EmployerOrgForm } from "@/components/portal/contracts/EmployerOrgForm";
import { canGenerateEngagements } from "@/lib/engagements/engagement-access";
import { legalFormLabelFr, sectorLabelFr } from "@/lib/contracts/display-labels";
import { listSectors } from "@/lib/contracts/grille";
import { loadCompensationPoliciesFile } from "@/lib/contracts/content-loader";
import { catalogForApi } from "@/lib/contracts/engagements/engagement-registry";
import { MandatsClientsWorkspace } from "@/components/portal/mandats/MandatsClientsWorkspace";
import { loadCrmOrgSnapshots } from "@/lib/portal/crm-org-snapshot";
import { ClientEngagementStatus, MatterStatus, scorpDb, SiteRole } from "@khalandras/db-scorp";

export default async function ContractsHomePage({
  searchParams,
}: {
  searchParams: Promise<{ create?: string; tab?: string; q?: string }>;
}) {
  const { user } = await requireContractsPortalUser();
  const staff = isContractsStaff(user);
  const canGenerateMandats = canGenerateEngagements(user);
  const showEngagementsAtelier = staff && canGenerateMandats;
  if (!(await hasEmployerPortalAccess(user))) {
    redirect("/portal/matters");
  }
  const sp = await searchParams;
  const showCreate = sp.create === "1";
  const initialQ = sp.q?.trim() ?? "";

  const orgs = await listAccessibleEmployerOrganizations(user);
  const canCreateOrg = canCreateEmployerOrgOnPortal(user);

  const orgIds = orgs.map((o) => o.id);
  const countsByOrg = new Map<string, { cdi: number; conventions: number; affaires: number }>();
  for (const id of orgIds) {
    countsByOrg.set(id, { cdi: 0, conventions: 0, affaires: 0 });
  }

  if (orgIds.length > 0) {
    const [cdiGroups, engGroups, matterGroups] = await Promise.all([
      scorpDb.employmentContract.groupBy({
        by: ["employerOrganizationId"],
        where: { employerOrganizationId: { in: orgIds } },
        _count: { _all: true },
      }),
      scorpDb.clientEngagement.groupBy({
        by: ["organizationId"],
        where: { organizationId: { in: orgIds } },
        _count: { _all: true },
      }),
      scorpDb.matter.groupBy({
        by: ["organizationId"],
        where: { organizationId: { in: orgIds }, status: MatterStatus.OPEN },
        _count: { _all: true },
      }),
    ]);
    for (const row of cdiGroups) {
      if (!row.employerOrganizationId) continue;
      const c = countsByOrg.get(row.employerOrganizationId);
      if (c) c.cdi = row._count._all;
    }
    for (const row of engGroups) {
      if (!row.organizationId) continue;
      const c = countsByOrg.get(row.organizationId);
      if (c) c.conventions = row._count._all;
    }
    for (const row of matterGroups) {
      if (!row.organizationId) continue;
      const c = countsByOrg.get(row.organizationId);
      if (c) c.affaires = row._count._all;
    }
  }

  const sectors = listSectors().map((s) => ({ id: s.id, labelFr: s.labelFr }));
  const defaultPolicyBySector = loadCompensationPoliciesFile().defaultPolicyBySector;

  const crmSnapshots = await loadCrmOrgSnapshots(orgIds);

  const negotiatingOrgIds = new Set<string>();
  if (orgIds.length > 0) {
    const negotiating = await scorpDb.clientEngagement.findMany({
      where: {
        organizationId: { in: orgIds },
        status: ClientEngagementStatus.NEGOTIATING,
      },
      select: { organizationId: true },
      distinct: ["organizationId"],
    });
    for (const row of negotiating) {
      if (row.organizationId) negotiatingOrgIds.add(row.organizationId);
    }
  }

  const orgCards = orgs.map((o) => {
    const crm = crmSnapshots.get(o.id);
    return {
      id: o.id,
      displayName: o.displayName,
      legalName: o.legalName,
      representativeName: o.representativeName,
      hasPatronAccount: o.ownerUserId != null,
      legalFormLabel: legalFormLabelFr(o.legalForm),
      logoStorageKey: o.logoStorageKey ?? null,
      sectorLabel: o.defaultSectorId ? sectorLabelFr(o.defaultSectorId) : null,
      counts: countsByOrg.get(o.id) ?? { cdi: 0, conventions: 0, affaires: 0 },
      crmStage: crm?.crmStage ?? "PROSPECT",
      accountTier: crm?.accountTier ?? "B",
      healthStatus: crm?.healthStatus ?? "green",
      healthHint: crm?.healthHint ?? "",
      hasFinalMandate: crm?.hasFinalMandate ?? false,
    };
  });

  const unassigned =
    showEngagementsAtelier
      ? await scorpDb.clientEngagement.findMany({
          where: { organizationId: null },
          orderBy: { updatedAt: "desc" },
          take: 80,
          select: {
            id: true,
            title: true,
            status: true,
            templateId: true,
            updatedAt: true,
          },
        })
      : [];

  const templates = showEngagementsAtelier
    ? catalogForApi().templates.map((t) => ({
          id: t.id,
          title: t.title,
          pole: t.pole,
          category: t.category,
        }))
    : [];

  const showCreateForm = canCreateOrg && (showCreate || orgs.length === 0);
  const structuresToolbarExtras =
    canCreateOrg && !showCreateForm ? (
      <Link
        href="/portal/tools/contracts?create=1&tab=structures"
        className="scorp-focus-ring shrink-0 rounded border border-[var(--portal-border)] px-2.5 py-1.5 text-xs text-white hover:border-[var(--scorp-gold)]"
      >
        + Nouvelle structure
      </Link>
    ) : null;

  const createOrgFormPanel = showCreateForm ? (
      <div className="portal-card p-4" id="nouvelle-fiche">
        <h2 className="text-sm font-medium text-white">Nouvelle fiche employeur</h2>
        <div className="mt-4">
          <EmployerOrgForm
            sectors={sectors}
            staff={staff}
            defaultPolicyBySector={defaultPolicyBySector}
            defaultSkipPatron={staff}
          />
        </div>
      </div>
    ) : null;

  const footerLinks = staff ? (
    <p className="mt-6 text-xs">
      <Link href="/portal/tools/contracts/all" className="scorp-link">
        Tous les CDI récents (vue transversale)
      </Link>
    </p>
  ) : null;

  const pageTitle = staff ? facadePortalContracts.listTitleStaff : facadePortalContracts.listTitle;
  const pageLead = staff ? facadePortalContracts.listLeadStaff : facadePortalContracts.listLead;

  return (
    <PortalPageFrame title={pageTitle} kicker={facadePortalContracts.kicker} headingLayout="inline">
      <p className="text-sm text-[var(--scorp-muted)]">{pageLead}</p>
      <p className="mt-4 text-xs text-[var(--scorp-muted)]">
        <Link href="/portal/conventions" className="scorp-link">
          {facadePortalContracts.interOrgContractLink}
        </Link>
        <span className="mt-1 block">{facadePortalContracts.interOrgContractHint}</span>
      </p>
      <div className="mt-4">
        <Suspense fallback={<p className="text-sm text-[var(--scorp-muted)]">Chargement…</p>}>
          <MandatsClientsWorkspace
            orgs={orgCards}
            negotiatingOrgIds={[...negotiatingOrgIds]}
            initialQ={initialQ}
            staff={staff}
            canGenerateMandats={canGenerateMandats}
            showUnassigned={showEngagementsAtelier}
            unassigned={unassigned.map((e) => ({
              ...e,
              updatedAt: e.updatedAt.toISOString(),
            }))}
            templates={templates}
            structuresToolbarExtras={structuresToolbarExtras}
            footerLinks={footerLinks}
            createOrgFormPanel={createOrgFormPanel}
          />
        </Suspense>
      </div>
      {!staff && user.siteRole === SiteRole.CLIENT && orgs.length === 1 ? (
        <p className="mt-4 text-xs text-[var(--scorp-muted)]">
          Une seule structure : le dossier s&apos;ouvre directement depuis « Ouvrir le dossier ».
        </p>
      ) : null}
    </PortalPageFrame>
  );
}