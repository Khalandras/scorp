import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { legalArticleMatchesCorpus } from "@/lib/legal/legal-code-pin-corpus";

describe("legal code pin corpus", () => {
  it("rejette un article d'un autre corpus", () => {
    assert.equal(legalArticleMatchesCorpus("seven-sa-2024", "seven-sa-2023"), false);
  });

  it("accepte le même corpus", () => {
    assert.equal(legalArticleMatchesCorpus("seven-sa-2024", "seven-sa-2024"), true);
  });
});