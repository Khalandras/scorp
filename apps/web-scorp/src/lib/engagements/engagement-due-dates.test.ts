import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeInstallmentDueAt } from "@/lib/engagements/engagement-due-dates";

describe("computeInstallmentDueAt", () => {
  const base = new Date("2026-01-15T10:00:00Z");

  it("on_sign", () => {
    const d = computeInstallmentDueAt(
      base,
      { id: "a", label: "A", kind: "percent", value: 50, dueRule: "on_sign" },
      0,
    );
    assert.equal(d?.toISOString(), base.toISOString());
  });

  it("days_after_sign", () => {
    const d = computeInstallmentDueAt(
      base,
      {
        id: "a",
        label: "A",
        kind: "percent",
        value: 50,
        dueRule: "days_after_sign",
        dueOffset: 7,
      },
      0,
    );
    assert.ok(d);
    assert.equal(d!.getTime() - base.getTime(), 7 * 24 * 60 * 60 * 1000);
  });
});