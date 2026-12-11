import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildLegalBasisHtml, resolveLegalArticles } from "@/lib/legal-acts/resolve-legal-articles";

describe("resolve-legal-articles", () => {
  it("résout des refs corpus et civiles pour mise en demeure", () => {
    const articles = resolveLegalArticles({
      corpusKey: "seven-wl-thomas",
      actKey: "mise_en_demeure_civile",
      activeModules: {},
    });
    assert.ok(articles.length >= 3);
    assert.ok(articles.some((a) => a.bodyHtml.includes("<p>")));
  });

  it("buildLegalBasisHtml produit le visa structuré", () => {
    const html = buildLegalBasisHtml({
      corpusKey: "seven-wl-thomas",
      actKey: "juge_incident",
      activeModules: { proc_191: true },
    });
    assert.match(html, /Visa des textes/);
    assert.match(html, /legal-ref/);
  });
});