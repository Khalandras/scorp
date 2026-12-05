/**
 * Active ledgerAccess pour rôles MANAGER et CEO (secours si CEO_DISCORD_IDS vide).
 * Usage: cd apps/web-scorp && npx tsx --env-file=.env ../../scripts/scorp-law/ensure-staff-ledger-access.ts
 */
import { SiteRole, scorpDb } from "@khalandras/db-scorp";

async function main() {
  const updated = await scorpDb.user.updateMany({
    where: { siteRole: { in: [SiteRole.CEO, SiteRole.MANAGER] } },
    data: { ledgerAccess: true },
  });
  console.log(`ledgerAccess activé pour ${updated.count} compte(s) CEO/MANAGER`);
}

main()
  .then(() => scorpDb.$disconnect())
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });