import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  defaultCorpusKey,
  defaultMatterCorpusKey,
  isLegalCorpusKey,
  resolveCorpusKey,
} from "@/lib/legal/legal-corpus-shared";
import { listCorpora } from "@/lib/legal/legal-corpus-registry";

describe("legal-corpus", () => {
  it("registry contient legacy et thomas", () => {
    const keys = listCorpora().map((c) => c.corpusKey);
    assert.ok(keys.includes("seven-wl-legacy"));
    assert.ok(keys.includes("seven-wl-thomas"));
  });

  it("priorité matter > query > cookie > défaut", () => {
    assert.equal(
      resolveCorpusKey({
        matterCorpus: "seven-wl-legacy",
        queryCorpus: "seven-wl-thomas",
        cookieCorpus: "seven-wl-thomas",
      }),
      "seven-wl-legacy",
    );
    assert.equal(
      resolveCorpusKey({
        queryCorpus: "seven-wl-legacy",
        cookieCorpus: "seven-wl-thomas",
      }),
      "seven-wl-legacy",
    );
    assert.equal(resolveCorpusKey({ cookieCorpus: "seven-wl-legacy" }), "seven-wl-legacy");
    assert.equal(resolveCorpusKey({}), defaultCorpusKey());
  });

  it("defaultMatterCorpusKey est une clé valide", () => {
    const key = defaultMatterCorpusKey();
    assert.ok(isLegalCorpusKey(key));
    assert.equal(key, "seven-wl-thomas");
  });
});