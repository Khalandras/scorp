import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  addCalendarDaysIso,
  commisWeekRangeUtc,
  parseWeekStart,
  parisCalendarDayIso,
  parisDayRangeUtc,
} from "@/lib/commis/commis-week";

describe("commis week", () => {
  it("parse weekStart", () => {
    assert.deepEqual(parseWeekStart("2026-01-05"), { y: 2026, m: 1, d: 5 });
    assert.equal(parseWeekStart("bad"), null);
  });

  it("parisDayRangeUtc inclut un matin tôt Paris dans le même jour civil", () => {
    const earlyParis = new Date("2026-01-06T06:30:00+01:00");
    const { gte, lt } = parisDayRangeUtc(earlyParis);
    assert.ok(earlyParis >= gte && earlyParis < lt);
    assert.equal(parisCalendarDayIso(earlyParis), "2026-01-06");
  });

  it("semaine couvre 7 jours", () => {
    const weekStart = "2026-01-05";
    const { gte, lt } = commisWeekRangeUtc(weekStart);
    assert.equal(addCalendarDaysIso(weekStart, 7), "2026-01-12");
    const diff = lt.getTime() - gte.getTime();
    assert.equal(diff, 7 * 24 * 3_600_000);
  });
});