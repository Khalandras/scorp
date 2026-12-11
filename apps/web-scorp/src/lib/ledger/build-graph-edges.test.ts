import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { legacyKindToCategory } from "@/lib/ledger/ledger-legacy-cover";
import { allowedEdgeCategories } from "@/lib/ledger/ledger-link-rules";

describe("build-graph edges", () => {
  it("autorise MEMBERSHIP person↔group", () => {
    const cats = allowedEdgeCategories(
      { kind: "person", id: "p1" },
      { kind: "group", id: "g1" },
    );
    assert.ok(cats.includes("MEMBERSHIP"));
  });

  it("mappe les kinds legacy vers catégories canoniques", () => {
    assert.equal(legacyKindToCategory("owns"), "PROPERTY");
    assert.equal(legacyKindToCategory("member_of"), "MEMBERSHIP");
    assert.equal(legacyKindToCategory("matter_link"), "CLIENT_DEFENSE");
    assert.equal(legacyKindToCategory("co_sighting"), "OBSERVATION");
  });
});