/**
 * Fiche client Zyan Parker + mandat pro bono Intégral (RP).
 * Usage: cd apps/web-scorp && npx tsx --env-file=.env ../../scripts/scorp-law/create-zyan-parker-probono-engagement.ts
 */
import { ClientEngagementStatus, scorpDb } from "../../packages/db-scorp/src/index.ts";
import { formatPersonName } from "../../apps/web-scorp/src/lib/client-record.ts";

const CLIENT = "Zyan Parker";
const TEMPLATE = "penal_fee_agreement";

async function staffId() {
  const u = await scorpDb.user.findFirst({
    where: { siteRole: { in: ["CEO", "MANAGER"] } },
    orderBy: { createdAt: "asc" },
  });
  if (!u) throw new Error("staff manquant");
  return u.id;
}

async function main() {
  const { applyProBonoFinancialDefaults } = await import(
    "../../apps/web-scorp/src/lib/contracts/engagements/engagement-params-base.ts"
  );
  const { resolveEngagementParams } = await import(
    "../../apps/web-scorp/src/lib/contracts/engagements/engagement-registry.ts"
  );
  const { hashEngagementParams } = await import(
    "../../apps/web-scorp/src/lib/contracts/engagements/engagement-params-hash.ts"
  );

  const userId = await staffId();
  const displayName = formatPersonName(CLIENT);
  let client = await scorpDb.clientRecord.findFirst({
    where: { displayName: { equals: displayName, mode: "insensitive" } },
  });
  if (!client) {
    client = await scorpDb.clientRecord.create({
      data: { displayName, createdById: userId },
    });
    console.log("Client créé", client.id, displayName);
  } else {
    console.log("Client existant", client.id, displayName);
  }

  const existing = await scorpDb.clientEngagement.findFirst({
    where: {
      templateId: TEMPLATE,
      clientLabel: { equals: displayName, mode: "insensitive" },
      status: "DRAFT",
    },
    select: { id: true, title: true },
  });
  if (existing) {
    console.log("Engagement brouillon déjà là", existing.id, existing.title);
    console.log(`Portail : /portal/tools/engagements/${existing.id}`);
    return;
  }

  const params = applyProBonoFinancialDefaults({
    clientLegalName: displayName,
    clientRepresentativeName: displayName,
    clientRepresentativeTitle: "Client",
    cabinetRepresentativeName: "Lazarus Sinclair",
    cabinetRepresentativeTitle: "Maître · Associé named partner",
    dureeSemaines: 12,
    confidentialiteSurvieAnnees: 10,
    missionObject:
      "Défense intégrale et priorité associé : stratégie complète, coordination DOJ, comparutions et actes judiciaires convenus, sans rémunération financière au titre des présentes.",
    modules: { comparution: true, plea: true, proces: true },
  });

  const merged = resolveEngagementParams(TEMPLATE, params);
  const eng = await scorpDb.clientEngagement.create({
    data: {
      templateId: TEMPLATE,
      status: ClientEngagementStatus.DRAFT,
      title: `${displayName} · Convention honoraires pénal`,
      paramsJson: merged as object,
      paramsHash: hashEngagementParams(merged),
      clientLabel: displayName,
      createdByUserId: userId,
    },
  });

  console.log("OK engagement", eng.id, eng.title);
  console.log(`Portail : /portal/tools/engagements/${eng.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());