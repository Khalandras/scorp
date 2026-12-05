/**
 * Active ledgerAccess + rôle ASSISTANT minimum pour les Discord IDs CEO (CEO_DISCORD_IDS).
 * Usage: cd apps/web-scorp && npx tsx --env-file=.env ../../scripts/scorp-law/ensure-ceo-ledger-access.ts
 */
import { SiteRole, scorpDb } from "@khalandras/db-scorp";

const raw = process.env.CEO_DISCORD_IDS ?? "";
const ids = raw
  .split(/[,\s]+/)
  .map((s) => s.trim())
  .filter(Boolean);

if (ids.length === 0) {
  console.error("CEO_DISCORD_IDS vide dans .env");
  process.exit(1);
}

const rank = (r: SiteRole) => {
  const order: SiteRole[] = [
    SiteRole.VISITOR,
    SiteRole.CLIENT,
    SiteRole.ASSISTANT,
    SiteRole.MANAGER,
    SiteRole.CEO,
  ];
  return order.indexOf(r);
};

async function main() {
  for (const discordId of ids) {
    const user = await scorpDb.user.findFirst({ where: { discordId } });
    if (!user) {
      console.warn(`Utilisateur Discord ${discordId} introuvable en base`);
      continue;
    }
    const needRole = rank(user.siteRole) < rank(SiteRole.ASSISTANT) ? SiteRole.ASSISTANT : user.siteRole;
    const updated = await scorpDb.user.update({
      where: { id: user.id },
      data: {
        ledgerAccess: true,
        ledgerWrite: user.ledgerWrite || true,
        siteRole: needRole,
      },
    });
    console.log(
      `OK ${updated.discordUsername ?? discordId}: ledgerAccess, siteRole=${updated.siteRole}`,
    );
  }
}

main()
  .then(() => scorpDb.$disconnect())
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });