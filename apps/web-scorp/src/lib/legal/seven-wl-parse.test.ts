import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseTextSheet } from "@/lib/legal/seven-wl-parse";

const SAMPLE = `PRÉAMBULE
Texte introductif du préambule.

TITRE I — Dispositions générales

Article 1 — Souveraineté
Le peuple est souverain.

Article 2 – Libertés fondamentales
Chaque citoyen jouit de droits inaliénables.

Article 38 — Exception
Ligne avec tiret cadratin Unicode.`;

describe("seven-wl-parse", () => {
  it("découpe les en-têtes Article avec tirets variés", () => {
    const articles = parseTextSheet("seven-wl-thomas", "constitution", SAMPLE);
    assert.ok(articles.length >= 3);
    const refs = articles.map((a) => a.reference);
    assert.ok(refs.includes("Article 1"));
    assert.ok(refs.includes("Article 2"));
    assert.ok(refs.includes("Article 38"));
    for (const a of articles) {
      assert.equal(a.corpusKey, "seven-wl-thomas");
      assert.ok(a.body.length >= 8);
    }
  });
});