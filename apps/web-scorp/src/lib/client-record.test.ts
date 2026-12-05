import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatPersonName } from "@/lib/client-record";

describe("formatPersonName", () => {
  it("formate prénom NOM", () => {
    assert.equal(formatPersonName("jade voss"), "Jade VOSS");
    assert.equal(formatPersonName("JADE VOSS"), "Jade VOSS");
  });
});
