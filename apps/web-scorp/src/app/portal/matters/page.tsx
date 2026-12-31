import { PortalPageFrame } from "@/components/portal/PortalPageFrame";
import {
  MattersListWorkspace,
  type SerializedMatterRow,
} from "@/components/portal/matters/MattersListWorkspace";
import { MattersToolbar } from "@/components/portal/matters/MattersToolbar";
import {
  buildMatterListWhere,
  matterListOrderBy,
  resolveMatterListSort,
  type MatterListSearchParams,
} from "@/lib/matter-list-query";
import { MatterFilterChips } from "@/components/portal/matters/MatterFilterChips";
import { MatterClientScopeNav } from "@/components/portal/matters/MatterClientScopeNav";
import { canViewAllMatters, isStaffMatterUser } from "@/lib/matter-access";
import { loadClientOrgContext } from "@/lib/org/client-org-context";
import { resolveOrgScope } from "@/lib/matter-scope";
import { loadPortalOrgOptions } from "@/lib/matter-portal-orgs";
import { requireUser } from "@/lib/session";
import Link from "next/link";
import { publicContractSharePageUrl } from "@/lib/contracts/contract-render-storage";
import { facadePortalNav } from "@/content/facade";
import { hasEmployerPortalAccess } from "@/lib/portal-employer-access";
import { MatterOrigin, scorpDb } from "@khalandras/db-scorp";
import {
  formatMatterListBordereauLine,
  type MatterBordereauPresenceSlice,
} from "@/lib/commis/matter-bordereau-summary";
import {
  compareMatterReferenceDesc,
  matterReferenceDate,
} from "@/lib/matter/matter-reference-date";

export default async function MattersPage({
  searchParams,
}: {
  searchParams: Promise<MatterListSearchParams>;
}) {
  const { user } = await requireUser();
  const params = await searchParams;
  const staff = isStaffMatterUser(user);
  const orgContext = staff ? undefined : await loadClientOrgContext(user.id);
  const portalOrgs = orgContext ? await loadPortalOrgOptions(orgContext) : [];
  const resolvedMembership = orgContext ? resolveOrgScope(orgContext, params.orgId) : undefined;
  const activeOrgId = resolvedMembership?.organizationId;
  const listParams: MatterListSearchParams = {
    ...params,
    orgId: params.scope === "org" ? (activeOrgId ?? params.orgId) : params.orgId,
  };
  const where = buildMatterListWhere(user, listParams, orgContext);

  const sort = resolveMatterListSort(params, staff);
  const [matters, personalContracts, employerPortalAccess] = await Promise.all([
    scorpDb.matter.findMany({
    where,
    orderBy: matterListOrderBy(sort),
    take: 50,
    include: {
      clientRecord: { select: { id: true, displayName: true } },
      organization: { select: { displayName: true } },
      assignments: {
        include: {
          user: {
            select: {
              id: true,
              discordUsername: true,
              profile: { select: { displayName: true } },
            },
          },
        },
      },
      ...(staff
        ? {
            favorites: { where: { userId: user.id }, select: { userId: true as const } },
            commisPresences: {
              orderBy: { startedAt: "asc" },
              select: {
                startedAt: true,
                lawyerUser: {
                  select: {
                    profile: { select: { displayName: true } },
                    discordUsername: true,
                  },
                },
              },
            },
          }
        : {}),
    },
  }),
    staff
      ? Promise.resolve([])
      : scorpDb.employmentContract.findMany({
          where: { ownerUserId: user.id, status: "FINAL" },
          orderBy: { updatedAt: "desc" },
          take: 10,
          select: { id: true, updatedAt: true, payloadJson: true },
        }),
    staff ? Promise.resolve(false) : hasEmployerPortalAccess(user),
  ]);

  const staffCabinetView =
    staff && canViewAllMatters(user) && (!params.assigned || params.assigned === "all");
  const frameProps = staff
    ? staffCabinetView
      ? {
          headingLayout: "inline" as const,
          kicker: "Cabinet",
          title: "Affaires · tout le cabinet",
        }
      : {
          headingLayout: "inline" as const,
          kicker: "Cabinet",
          title: "Affaires confiées",
        }
    : { kicker: "Dossier personnel", title: facadePortalNav.mattersClient };

  return (
    <PortalPageFrame {...frameProps}>
      {!staff && portalOrgs.length > 0 ? (
        <MatterClientScopeNav params={params} orgs={portalOrgs} activeOrgId={activeOrgId} />
      ) : null}
      <MatterFilterChips params={params} />
      {!staff && personalContracts.length > 0 ? (
        <section className="portal-card mt-4 p-4 text-sm">
          <h2 className="text-sm font-medium text-white">Mes contrats reçus</h2>
          <p className="mt-1 text-xs text-[var(--scorp-muted)]">
            Fiches d&apos;embauche finalisées à votre nom. Le menu Entreprises apparaît si vous gérez une
            structure.
          </p>
          <ul className="mt-3 space-y-2">
            {personalContracts.map((c) => {
              const payload = c.payloadJson as {
                contract?: { jobTitle?: string };
                employer?: { tradeName?: string };
              };
              const job = payload?.contract?.jobTitle ?? "CDI";
              const emp = payload?.employer?.tradeName ?? "";
              return (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[var(--scorp-muted)]">
                    {job}
                    {emp ? ` · ${emp}` : ""}
                  </span>
                  <Link href={publicContractSharePageUrl(c.id)} className="scorp-link text-xs">
                    Voir la fiche
                  </Link>
                </li>
              );
            })}
          </ul>
          {employerPortalAccess ? (
            <p className="mt-3 text-xs">
              <Link href="/portal/tools/contracts" className="scorp-link">
                {facadePortalNav.structureLinkFromMatter}
              </Link>
            </p>
          ) : null}
        </section>
      ) : null}
      <MattersToolbar user={user} params={params} sort={sort} />
      {matters.length === 0 ? (
        <p className="mt-4 text-sm text-[var(--scorp-muted)]">
          {staff ? "Aucun dossier pour ces critères." : "Aucun dossier ne vous est associé."}
        </p>
      ) : (
        <MattersListWorkspace
          matters={(() => {
            const rows = matters.map((m): SerializedMatterRow => {
            const favs = "favorites" in m && Array.isArray(m.favorites) ? m.favorites : [];
            const commisPresencesRaw =
              "commisPresences" in m && Array.isArray(m.commisPresences)
                ? (m.commisPresences as unknown as MatterBordereauPresenceSlice[])
                : undefined;
            const commisPresencesWithStart =
              "commisPresences" in m && Array.isArray(m.commisPresences)
                ? (m.commisPresences as unknown as { startedAt: Date }[])
                : undefined;
            const isCommis = m.origin === MatterOrigin.COMMIS_OFFICE;
            const bordereauLine = staff
              ? formatMatterListBordereauLine(isCommis, commisPresencesRaw, {
                  status: m.status,
                  closedAt: m.closedAt,
                })
              : null;
            const firstCommisPresenceAt = commisPresencesWithStart?.[0]?.startedAt ?? null;
            const referenceAt = matterReferenceDate({
              origin: m.origin,
              factsAt: m.factsAt,
              openedAt: m.openedAt,
              firstCommisPresenceAt,
            });
            return {
              id: m.id,
              number: m.number,
              title: m.title,
              type: m.type,
              origin: m.origin,
              status: m.status,
              openedAt: m.openedAt.toISOString(),
              updatedAt: m.updatedAt.toISOString(),
              factsAt: m.factsAt?.toISOString() ?? null,
              referenceAt: referenceAt.toISOString(),
              nextDeadlineAt: m.nextDeadlineAt?.toISOString() ?? null,
              organizationId: m.organizationId,
              organizationDisplayName: m.organization?.displayName ?? null,
              clientRecord: m.clientRecord,
              assignments: m.assignments.map((a) => ({
                role: a.role,
                userId: a.user.id,
                user: {
                  profile: a.user.profile,
                  discordUsername: a.user.discordUsername,
                },
              })),
              isFavorite: favs.length > 0,
              bordereauLine,
            };
            });
            rows.sort(compareMatterReferenceDesc);
            return rows;
          })()}
          staffMode={staff}
          userId={user.id}
          showMineFilter={staff}
        />
      )}
    </PortalPageFrame>
  );
}