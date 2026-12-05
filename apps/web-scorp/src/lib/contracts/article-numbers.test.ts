import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { applyArticleNumbers } from "./article-numbers";

describe("applyArticleNumbers", () => {
  it("signatures = dernier article numéroté, certification sans numéro", () => {
    const sections = [
      "## Parties\n\nA",
      "## Définitions\n\nB",
      "## Clause · Test\n\nD",
      "## Signatures\n\nC",
      "## Certification\n\nE",
    ];
    const out = applyArticleNumbers(sections, "full");
    assert.match(out[0]!, /^## 1\. Parties/);
    assert.match(out[1]!, /^## 2\. Définitions/);
    assert.match(out[2]!, /^## 3\. Clause/);
    assert.match(out[3]!, /^## 4\. Signatures/);
    assert.match(out[4]!, /^## Certification/);
    assert.doesNotMatch(out[4]!, /^## \d+\./);
  });
});