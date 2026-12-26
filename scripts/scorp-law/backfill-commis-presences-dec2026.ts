/**
 * Présences commis manquantes · pénal nov–déc 2026 (idempotent).
 * Usage: npx tsx --env-file=apps/web-scorp/.env scripts/scorp-law/backfill-commis-presences-dec2026.ts
 */
import type { CommisActBillingStatus } from "../../packages/db-scorp/src/index.ts";
import { scorpDb } from "../../packages/db-scorp/src/index.ts";
import {
  COMMIS_LOCATION_MRPD,
  GAV_POSTE_BILLING,
  matterCommisLawyerIds,
  PLEA_CLOSED_BILLING,
  PLEA_OPEN_BILLING,
  scriptStaffUserId,
  upsertCommisPresencesForMatter,
} from "./lib/seed-commis-presence.ts";

type Row = {
  number: string;
  startedAt: Date;
  location?: string;
  notes: string;
  billing: {
    actComparution: boolean;
    pleaStatus: CommisActBillingStatus;
    trialStatus: CommisActBillingStatus;
  };
};

const ROWS: Row[] = [
  {
    number: "SCORP-2026-6402",
    startedAt: new Date("2026-12-06T23:50:00.000Z"),
    notes: "GAV poste · Paleto 06/12 · Mike JOHNSON",
    billing: GAV_POSTE_BILLING,
  },
  {
    number: "SCORP-2026-6668",
    startedAt: new Date("2026-12-06T23:50:00.000Z"),
    location: "Paleto",
    notes: "Fusillade Paleto · Alexis JOHNSON · même soir",
    billing: GAV_POSTE_BILLING,
  },
  {
    number: "SCORP-2026-2774",
    startedAt: new Date("2026-12-12T19:00:00.000Z"),
    notes: "GAV poste · Coby STERLING · 12/12",
    billing: GAV_POSTE_BILLING,
  },
  {
    number: "SCORP-2026-3972",
    startedAt: new Date("2026-12-13T02:00:00.000Z"),
    notes: "Comparution plea · Jason SULLY · Freeway EST",
    billing: PLEA_CLOSED_BILLING,
  },
  {
    number: "SCORP-2026-2890",
    startedAt: new Date("2026-12-14T23:45:00.000Z"),
    notes: "Plea Rockford stup · Noah LINDHOLM",
    billing: PLEA_CLOSED_BILLING,
  },
  {
    number: "SCORP-2026-3195",
    startedAt: new Date("2026-12-15T00:30:00.000Z"),
    notes: "Plea ATM · 301 MIN 2 · Ernestio LOPEZ",
    billing: PLEA_CLOSED_BILLING,
  },
  {
    number: "SCORP-2026-6395",
    startedAt: new Date("2026-12-15T00:45:00.000Z"),
    notes: "Plea ATM · 301 MIN 2 · Percy DUDLEY (15/12)",
    billing: PLEA_CLOSED_BILLING,
  },
  {
    number: "SCORP-2026-8422",
    startedAt: new Date("2026-12-16T23:30:00.000Z"),
    notes: "Plea Cypress conteneur · Noah LINDHOLM",
    billing: PLEA_CLOSED_BILLING,
  },
  {
    number: "SCORP-2026-4739",
    startedAt: new Date("2026-12-19T23:45:00.000Z"),
    notes: "Plea Vespucci · Jayden PRICE",
    billing: PLEA_CLOSED_BILLING,
  },
  {
    number: "SCORP-2026-1699",
    startedAt: new Date("2026-12-23T22:30:00.000Z"),
    notes: "Plea ATM Little Seoul · Percy DUDLEY",
    billing: PLEA_CLOSED_BILLING,
  },
  {
    number: "SCORP-2026-6177",
    startedAt: new Date("2026-12-22T22:30:00.000Z"),
    location: "Fuente Blanca",
    notes: "Prise d'otage · Aaliyah BROOKS · 1er déplacement",
    billing: PLEA_OPEN_BILLING,
  },
];

async function main() {
  const staff = await scriptStaffUserId();
  for (const row of ROWS) {
    const matter = await scorpDb.matter.findUnique({
      where: { number: row.number },
      select: { id: true, title: true },
    });
    if (!matter) {
      console.log("MISSING", row.number);
      continue;
    }
    const { leadLawyerUserId, associateLawyerUserId } = await matterCommisLawyerIds(matter.id);
    const result = await upsertCommisPresencesForMatter({
      matterId: matter.id,
      startedAt: row.startedAt,
      createdByUserId: staff,
      leadLawyerUserId,
      associateLawyerUserId,
      location: row.location ?? COMMIS_LOCATION_MRPD,
      notes: row.notes,
      billing: row.billing,
    });
    console.log(result.toUpperCase(), row.number, matter.title.slice(0, 48));
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => scorpDb.$disconnect());