/**
 * Rattrapage accès portail dirigeants org + grants membres + fusion fiches client homonymes.
 * Usage :
 *   npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/backfill-portal-org-access.ts --dry-run
 *   npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/backfill-portal-org-access.ts --apply
 */
import { grantsForOrgRole, parseOrgGrants, ORG_GRANT_KEYS, hasOrgGrant } from "../../apps/web-scorp/src/lib/org/grants.ts";
import { syncOrgPortalAccessForUser } from "../../apps/web-scorp/src/lib/portal/sync-org-portal-access.ts";
import { OrgRole, OrganizationMemberStatus, scorpDb } from "@khalandras/db-scorp";

const apply = process.argv.includes("--apply");
const dryRun = !apply;

async function promoteVisitorsWithOrgLeadership() {
  const rows = await scorpDb.user.findMany({
    where: {
      siteRole: "VISITOR",
      organizationMembers: {
        some: {
          status: OrganizationMemberStatus.ACTIVE,
          orgRole: { in: [OrgRole.CEO, OrgRole.CO_OWNER, OrgRole.MANAGER] },
        },
      },
    },
    select: { id: true, loginUsername: true },
  });
  console.log(`VISITOR + dirigeant org actif : ${rows.length}`);
  for (const u of rows) {
    console.log(`  promote ${u.loginUsername ?? u.id}`);
    if (apply) await syncOrgPortalAccessForUser(u.id, { becameActive: true });
  }
}

async function resyncWeakGrants() {
  const members = await scorpDb.organizationMember.findMany({
    where: { status: OrganizationMemberStatus.ACTIVE },
    select: { id: true, orgRole: true, grants: true },
  });
  let fixed = 0;
  for (const m of members) {
    const parsed = parseOrgGrants(m.grants);
    const expected = grantsForOrgRole(m.orgRole);
    let weak = Object.keys(parsed).length === 0;
    if (!weak) {
      for (const key of ORG_GRANT_KEYS) {
        if (expected[key] === true && !hasOrgGrant(parsed, key)) {
          weak = true;
          break;
        }
      }
    }
    if (weak) {
      fixed++;
      if (apply) {
        await scorpDb.organizationMember.update({
          where: { id: m.id },
          data: { grants: expected },
        });
      }
    }
  }
  console.log(`Grants membres à resynchroniser : ${fixed}`);
}

type DupeRow = { nom: string; ids: string[] };

async function listDuplicateClients(): Promise<DupeRow[]> {
  return scorpDb.$queryRaw<DupeRow[]>`
    SELECT lower(trim("displayName")) AS nom, array_agg(id ORDER BY "createdAt") AS ids
    FROM "ClientRecord"
    GROUP BY lower(trim("displayName"))
    HAVING count(*) > 1
  `;
}

async function pickCanonicalClientId(ids: string[]): Promise<string> {
  const rows = await scorpDb.clientRecord.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      linkedUserId: true,
      createdAt: true,
      _count: {
        select: {
          matters: true,
          employerOrganizations: true,
          inboxThreads: true,
          accountClaimRequests: true,
        },
      },
    },
  });
  rows.sort((a, b) => {
    const score = (r: typeof rows[0]) =>
      (r.linkedUserId ? 1000 : 0) +
      r._count.matters * 10 +
      r._count.employerOrganizations * 5 +
      r._count.accountClaimRequests * 3 +
      r._count.inboxThreads;
    const d = score(b) - score(a);
    if (d !== 0) return d;
    return a.createdAt.getTime() - b.createdAt.getTime();
  });
  return rows[0]!.id;
}

async function mergeClientRecords(canonicalId: string, duplicateId: string) {
  if (canonicalId === duplicateId) return;

  await scorpDb.$transaction(async (tx) => {
    await tx.matter.updateMany({
      where: { clientRecordId: duplicateId },
      data: { clientRecordId: canonicalId },
    });
    await tx.employerOrganization.updateMany({
      where: { clientRecordId: duplicateId },
      data: { clientRecordId: canonicalId },
    });
    await tx.inboxThread.updateMany({
      where: { clientRecordId: duplicateId },
      data: { clientRecordId: canonicalId },
    });
    await tx.portalInvite.updateMany({
      where: { clientRecordId: duplicateId },
      data: { clientRecordId: canonicalId },
    });
    await tx.accountClaimRequest.updateMany({
      where: { clientRecordId: duplicateId },
      data: { clientRecordId: canonicalId },
    });
    await tx.matterParticipant.updateMany({
      where: { clientRecordId: duplicateId },
      data: { clientRecordId: canonicalId },
    });

    const dup = await tx.clientRecord.findUnique({ where: { id: duplicateId } });
    const canon = await tx.clientRecord.findUnique({ where: { id: canonicalId } });
    if (dup && canon) {
      const aliases = [...new Set([...canon.aliases, ...dup.aliases, dup.displayName])].filter(
        (a) => a !== canon.displayName,
      );
      if (dup.linkedUserId && !canon.linkedUserId) {
        await tx.clientRecord.update({
          where: { id: canonicalId },
          data: { linkedUserId: dup.linkedUserId, aliases },
        });
      } else if (aliases.length > canon.aliases.length) {
        await tx.clientRecord.update({
          where: { id: canonicalId },
          data: { aliases },
        });
      }
    }

    await tx.clientRecord.delete({ where: { id: duplicateId } });
  });
}

async function mergeDuplicateClients() {
  const dupes = await listDuplicateClients();
  console.log(`Homonymes ClientRecord : ${dupes.length} groupes`);
  for (const group of dupes) {
    const canonicalId = await pickCanonicalClientId(group.ids);
    const losers = group.ids.filter((id) => id !== canonicalId);
    console.log(`  "${group.nom}" → garde ${canonicalId}, fusion ${losers.join(", ")}`);
    if (apply) {
      for (const loser of losers) {
        await mergeClientRecords(canonicalId, loser);
      }
    }
  }
}

async function main() {
  console.log(dryRun ? "=== dry-run ===" : "=== apply ===");
  await promoteVisitorsWithOrgLeadership();
  await resyncWeakGrants();
  await mergeDuplicateClients();
  if (dryRun) {
    console.log("Relance avec --apply pour écrire en base.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());