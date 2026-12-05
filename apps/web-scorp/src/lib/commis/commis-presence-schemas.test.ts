import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createCommisPresenceSchema } from "@/lib/commis/commis-presence-schemas";

describe("createCommisPresenceSchema", () => {
  it("accepte co-commis sans startedAt", () => {
    const r = createCommisPresenceSchema.safeParse({
      primaryPresenceId: "parent-id",
      lawyerUserId: "lawyer-id",
    });
    assert.equal(r.success, true);
  });

  it("refuse présence principale sans startedAt", () => {
    const r = createCommisPresenceSchema.safeParse({ lawyerUserId: "x" });
    assert.equal(r.success, false);
  });
});