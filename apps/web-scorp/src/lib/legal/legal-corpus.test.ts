import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  defaultCorpusKey,
  defaultMatterCorpusKey,
  isLegalCorpusKey,
  resolveCorpusKey,
} from "@/lib/legal/legal-corpus-shared";
import { listActiveCorpora, listCorpora, loadCorporaRegistry } from "@/lib/legal/legal-corpus-registry";

describe("legal-corpus", () => {
  it("registry contient legacy et thomas (thomas deprecated)", () => {
    const keys = listCorpora().map((c) => c.corpusKey);
    assert.ok(keys.includes("seven-wl-legacy"));
    assert.ok(keys.includes("seven-wl-thomas"));
    const thomas = listCorpora().find((c) => c.corpusKey === "seven-wl-thomas");
    assert.equal(thomas?.deprecated, true);
    assert.ok(listActiveCorpora().every((c) => !c.deprecated));
    assert.equal(listActiveCorpora().length, 1);
  });

  it("priorité matter > query > cookie > défaut legacy", () => {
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
    assert.equal(resolveCorpusKey({}), "seven-wl-legacy");
    assert.equal(resolveCorpusKey({}), defaultCorpusKey());
  });

  it("rebond thomas vers legacy (affaire, cookie, query)", () => {
    assert.equal(resolveCorpusKey({ matterCorpus: "seven-wl-thomas" }), "seven-wl-legacy");
    assert.equal(resolveCorpusKey({ cookieCorpus: "seven-wl-thomas" }), "seven-wl-legacy");
    assert.equal(resolveCorpusKey({ queryCorpus: "seven-wl-thomas" }), "seven-wl-legacy");
  });

  it("defaultMatterCorpusKey et registry default alignés legacy", () => {
    const key = defaultMatterCorpusKey();
    assert.ok(isLegalCorpusKey(key));
    assert.equal(key, "seven-wl-legacy");
    assert.equal(loadCorporaRegistry().defaultCorpusKey, "seven-wl-legacy");
  });
});