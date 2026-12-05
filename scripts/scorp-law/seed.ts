/**
 * Seed S·CORP. : corpus Seven WL, infractions, ledger démo.
 * Usage : npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/seed.ts [--replace-legal]
 */
import { scorpDb } from "../../packages/db-scorp/src/index.ts";
import { readFileSync } from "node:fs";
import path from "node:path";
import { runSeedLedgerConstellation } from "./seed-ledger-constellation.ts";

async function main() {
  const articlesPath = path.join(process.cwd(), "content/scorp-law/legal/seven-wl/articles.json");
  const raw = readFileSync(articlesPath, "utf8");
  const articles = JSON.parse(raw) as {
    reference: string;
    slug: string;
    title: string;
    body: string;
    sortOrder: number;
    chapterPath?: string;
    workKey: string;
  }[];

  if (process.argv.includes("--replace-legal")) {
    await scorpDb.$executeRawUnsafe(
      'TRUNCATE TABLE "MatterArticlePin", "LegalArticle" RESTART IDENTITY CASCADE',
    );
    const batch = 20;
    for (let i = 0; i < articles.length; i += batch) {
      await scorpDb.legalArticle.createMany({
        data: articles.slice(i, i + batch),
        skipDuplicates: true,
      });
      if ((i + batch) % 500 < batch) console.log(`… ${Math.min(i + batch, articles.length)}/${articles.length} articles`);
    }
  } else {
    for (const a of articles) {
      await scorpDb.legalArticle.upsert({
        where: { slug: a.slug },
        create: a,
        update: {
          title: a.title,
          body: a.body,
          reference: a.reference,
          sortOrder: a.sortOrder,
          chapterPath: a.chapterPath,
          workKey: a.workKey,
        },
      });
    }
  }

  const seedLegacyOffenses = process.env.SCORP_SEED_LEGACY_OFFENSES === "1";
  const offenses = seedLegacyOffenses
    ? [
    {
      code: "vol-simple",
      label: "Vol simple",
      codePenalRef: "Seven WL",
      sentenceBookRef: "Article 420",
      rules: [{ penaltyType: "detention", minValue: 2, maxValue: 8, unit: "hours" }],
    },
    {
      code: "agression",
      label: "Agression sur agent",
      codePenalRef: "Seven WL",
      rules: [{ penaltyType: "detention", minValue: 4, maxValue: 12, unit: "hours" }],
    },
    {
      code: "port-arme",
      label: "Port d'arme illégal",
      codePenalRef: "Seven WL",
      rules: [
        { penaltyType: "detention", minValue: 6, maxValue: 24, unit: "hours" },
        { penaltyType: "fine", minValue: 5000, maxValue: 15000, unit: "USD" },
      ],
    },
    {
      code: "outrage",
      label: "Outrage à magistrat",
      codePenalRef: "Article 100",
      rules: [{ penaltyType: "detention", minValue: 1, maxValue: 4, unit: "hours" }],
    },
    {
      code: "fuite",
      label: "Refus d'obtempérer / fuite",
      codePenalRef: "Seven WL",
      rules: [{ penaltyType: "detention", minValue: 2, maxValue: 6, unit: "hours" }],
    },
  ]
    : [];

  let order = 0;
  for (const o of offenses) {
    const { rules, ...offense } = o;
    await scorpDb.offense.upsert({
      where: { code: offense.code },
      create: {
        ...offense,
        sortOrder: order++,
        rules: { create: rules.map((r) => ({ ...r, recidivismMultiplierMin: 1.2, recidivismMultiplierMax: 1.5 })) },
      },
      update: {
        label: offense.label,
        codePenalRef: offense.codePenalRef,
        sentenceBookRef: offense.sentenceBookRef,
      },
    });
  }

  if (process.argv.includes("--matters-demo")) {
    const demoClient = await scorpDb.clientRecord.upsert({
      where: { id: "demo-client-record-v2" },
      create: {
        id: "demo-client-record-v2",
        displayName: "Martin Aubert (démo)",
        aliases: ["M. Aubert"],
      },
      update: {},
    });
    const existingMatter = await scorpDb.matter.findFirst({
      where: { title: "Démo dossier pénal v2" },
    });
    if (!existingMatter) {
      const staff = await scorpDb.user.findFirst({
        where: { siteRole: { in: ["ASSISTANT", "MANAGER", "CEO"] } },
      });
      const matter = await scorpDb.matter.create({
        data: {
          number: `SCORP-${new Date().getFullYear()}-DEMO`,
          title: "Démo dossier pénal v2",
          type: "PENAL",
          clientRecordId: demoClient.id,
          origin: "RETAINER",
          status: "OPEN",
        },
      });
      if (staff) {
        await scorpDb.matterAssignment.create({
          data: {
            matterId: matter.id,
            userId: staff.id,
            role: "LEAD",
          },
        });
      }
    }
  }

  if (process.argv.includes("--ledger-constellation")) {
    await runSeedLedgerConstellation();
  }

  console.log(`S·CORP. seed OK (${articles.length} articles Seven WL, ${offenses.length} infractions)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());
