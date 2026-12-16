import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getSignificantTerms, referenceMatchTier, scoreArticle } from "@/lib/legal/legal-search-scoring";
import { expandWithSynonymGroups } from "@/lib/legal/legal-search-synonyms";

describe("legal search scoring", () => {
  it("score AND au-dessus de OR partiel", () => {
    const sig = getSignificantTerms("vol arme");
    const all = scoreArticle(
      { reference: "Art. 1", title: "Vol avec arme", body: "vol commis avec arme", workKey: "seven-code-penal-crimes-et-peines", sortOrder: 1 },
      sig,
      "vol arme",
    );
    const partial = scoreArticle(
      { reference: "Art. 2", title: "Autre", body: "seulement vol", workKey: "seven-code-penal-crimes-et-peines", sortOrder: 2 },
      sig,
      "vol arme",
    );
    assert.ok(all > partial);
  });

  it("referenceMatchTier exact et dérivé", () => {
    assert.equal(referenceMatchTier("301", "301"), "exact");
    assert.equal(referenceMatchTier("301.1", "301"), "derived");
  });

  it("synonyme braquage enrichit les termes", () => {
    const expanded = expandWithSynonymGroups(["braquage"]);
    assert.ok(expanded.some((t) => t.includes("vol") || t.includes("braquage")));
    assert.ok(expanded.length >= 2);
  });
});