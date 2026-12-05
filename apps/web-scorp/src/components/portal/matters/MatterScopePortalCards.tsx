import { PortalCard } from "@/components/portal/PortalCard";
import { canViewAllMatters, isStaffMatterUser, type MatterAccessUser } from "@/lib/matter-access";
import { buildMatterListWhere } from "@/lib/matter-list-query";
import { loadClientOrgContext } from "@/lib/org/client-org-context";
import { resolveOrgScope } from "@/lib/matter-scope";
import { loadPortalOrgOptions } from "@/lib/matter-portal-orgs";
import type { Prisma } from "@khalandras/db-scorp";
import { MatterStatus, scorpDb } from "@khalandras/db-scorp";

async function countOpen(where: Prisma.MatterWhereInput) {
  return scorpDb.matter.count({
    where: { AND: [where, { status: MatterStatus.OPEN }] },
  });
}

export async function MatterScopePortalCards({
  user,
  staggerStart,
}: {
  user: MatterAccessUser;
  staggerStart: number;
}) {
  const staff = isStaffMatterUser(user);

  if (staff && !canViewAllMatters(user)) {
    const where = buildMatterListWhere(user, { assigned: "me" }, undefined);
    const open = await countOpen(where);
    return (
      <PortalCard
        href="/portal/matters?assigned=me"
        title="Dossiers"
        text={`Vos assignations · ${open} ouverte${open === 1 ? "" : "s"}`}
        tool="matters"
        staggerIndex={staggerStart}
      />
    );
  }

  if (staff && canViewAllMatters(user)) {
    const where = buildMatterListWhere(user, { assigned: "all" }, undefined);
    const open = await countOpen(where);
    return (
      <PortalCard
        href="/portal/matters?assigned=all"
        title="Dossiers cabinet"
        text={`Tout le cabinet · ${open} affaire${open === 1 ? "" : "s"} ouverte${open === 1 ? "" : "s"}`}
        tool="matters"
        staggerIndex={staggerStart}
      />
    );
  }

  const orgContext = await loadClientOrgContext(user.id);
  const orgs = await loadPortalOrgOptions(orgContext);

  if (orgs.length > 0) {
    const personalWhere = buildMatterListWhere(user, { scope: "personal" }, orgContext);
    const personalOpen = await countOpen(personalWhere);
    const membership = resolveOrgScope(orgContext);
    const orgId = membership?.organizationId ?? orgs[0]?.id;
    const orgName = orgs.find((o) => o.id === orgId)?.displayName ?? "Entreprise";
    const orgWhere = buildMatterListWhere(
      user,
      { scope: "org", orgId },
      orgContext,
    );
    const orgOpen = await countOpen(orgWhere);

    return (
      <>
        <PortalCard
          href="/portal/matters?scope=personal"
          title="Mes affaires"
          text={`Dossiers qui vous concernent · ${personalOpen} ouverte${personalOpen === 1 ? "" : "s"}`}
          tool="matters"
          staggerIndex={staggerStart}
        />
        <PortalCard
          href={`/portal/matters?scope=org&orgId=${encodeURIComponent(orgId ?? "")}`}
          title={orgName}
          text={`Affaires de la structure · ${orgOpen} ouverte${orgOpen === 1 ? "" : "s"}`}
          tool="matters"
          staggerIndex={staggerStart + 1}
        />
      </>
    );
  }

  const where = buildMatterListWhere(user, {}, orgContext);
  const open = await countOpen(where);
  return (
    <PortalCard
      href="/portal/matters"
      title="Dossiers"
      text={`Suivi des affaires confiées · ${open} ouverte${open === 1 ? "" : "s"}`}
      tool="matters"
      staggerIndex={staggerStart}
    />
  );
}