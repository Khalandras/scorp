import assert from "node:assert/strict";
import test from "node:test";
import { MatterOrigin, MatterStatus } from "@khalandras/db-scorp";
import { commisBordereauPresenceWhereForWeek } from "@/lib/commis/fetch-commis-bordereau";
import { commisWeekRangeUtc } from "@/lib/commis/commis-week";

test("commisBordereauPresenceWhereForWeek filtre clôture et pas startedAt", () => {
  const weekStart = "2026-01-05";
  const { gte, lt } = commisWeekRangeUtc(weekStart);
  const where = commisBordereauPresenceWhereForWeek(weekStart);
  assert.deepEqual(where.matter?.origin, MatterOrigin.COMMIS_OFFICE);
  assert.deepEqual(where.matter?.status, MatterStatus.CLOSED);
  assert.deepEqual(where.matter?.closedAt, { gte, lt });
  assert.equal(where.startedAt, undefined);
});