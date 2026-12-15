/**
 * Kaila SHELLMAAN · Brinks 14/12 · abandon des charges · RA LSPD supprimé (pas en base).
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/close-kaila-brinks-abandon-dec2026.ts
 */
import {
  MatterChargeProsecutionStatus,
  MatterChargeStrategy,
  MatterEventType,
  MatterStatus,
  scorpDb,
} from "../../packages/db-scorp/src/index.ts";

const MATTER_NUMBER = "SCORP-2026-6859";
const CLOSED_AT = new Date("2026-12-14T23:30:00.000Z");
const PROC_HINT =
  "Clos · abandon des charges (DOJ/LSPD). RA lié à l'épisode supprimé côté police · jamais importé cabinet. Déplacement commis : négociation aboutie au non-lieu.";

async function staffId() {
  const u = await scorpDb.user.findFirst({
    where: { siteRole: { in: ["CEO", "MANAGER"] } },
    orderBy: { createdAt: "asc" },
  });
  if (!u) throw new Error("staff manquant");
  return u.id;
}

async function main() {
  const userId = await staffId();
  const matter = await scorpDb.matter.findFirst({
    where: { number: MATTER_NUMBER },
    include: { charges: true, reports: true, commisPresences: true },
  });
  if (!matter) throw new Error(`dossier ${MATTER_NUMBER} introuvable`);

  await scorpDb.matter.update({
    where: { id: matter.id },
    data: { status: MatterStatus.CLOSED, procedureHint: PROC_HINT },
  });

  for (const ch of matter.charges) {
    await scorpDb.matterCharge.update({
      where: { id: ch.id },
      data: {
        prosecutionStatus: MatterChargeProsecutionStatus.DROPPED,
        strategy: MatterChargeStrategy.UNDECIDED,
        retained: false,
        pleaNotes: "Abandon des charges · décision parquet / suppression poursuite.",
        trialNotes: `${ch.trialNotes ?? ""} · Chef provisoire MDT · non maintenu.`,
      },
    });
  }

  if (matter.reports.length) {
    for (const r of matter.reports) {
      await scorpDb.reportAnalysis.deleteMany({ where: { reportId: r.id } });
      await scorpDb.policeReport.delete({ where: { id: r.id } });
    }
    console.log(`Supprimé ${matter.reports.length} RA en base`);
  }

  for (const p of matter.commisPresences) {
    await scorpDb.commisPresence.update({
      where: { id: p.id },
      data: {
        endedAt: CLOSED_AT,
        pleaStatus: "NO",
        trialStatus: "NO",
        notes: [
          p.notes,
          "15/12 : abandon des charges · RA LSPD supprimé pour Kaila · clôture sans plaidoyer.",
        ]
          .filter(Boolean)
          .join(" · "),
      },
    });
  }

  const eventLabel = "Abandon des charges · clôture";
  const has = await scorpDb.matterEvent.findFirst({
    where: { matterId: matter.id, label: eventLabel },
  });
  if (!has) {
    await scorpDb.matterEvent.create({
      data: {
        matterId: matter.id,
        occurredAt: CLOSED_AT,
        eventType: MatterEventType.PROCEDURE_ADVANCED,
        label: eventLabel,
        description:
          "Parquet / LSPD : abandon. RA retiré côté police. Tous chefs MDT provisoires rayés. Pas de suite pénale.",
        createdById: userId,
      },
    });
  }

  const note =
    "Sortie RP 15/12 : conseil au poste · abandon des charges confirmé · suppression du RA LSPD lié à Kaila (non conservé au portail).";
  const hasNote = await scorpDb.matterInternalNote.findFirst({
    where: { matterId: matter.id, content: { contains: "abandon des charges" } },
  });
  if (!hasNote) {
    await scorpDb.matterInternalNote.create({
      data: {
        matterId: matter.id,
        authorUserId: userId,
        content: note,
        pinned: true,
      },
    });
  }

  console.log(`OK ${matter.number} · ${matter.title} · CLOSED · abandon`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());