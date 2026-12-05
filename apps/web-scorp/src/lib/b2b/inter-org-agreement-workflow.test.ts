import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatLineItemsBlock, sumSelectedOfferings } from "@/lib/b2b/b2b-org-prefill";
import { newB2bReference } from "@/lib/b2b/b2b-reference";
import { loadB2bCatalog, previewB2bBody, resolveB2bParams } from "@/lib/contracts/b2b/b2b-agreement-registry";
import { renderB2bAgreementDocument } from "@/lib/contracts/b2b/render-b2b-agreement-document";

describe("b2b catalog", () => {
  it("charge le template convention_cadre", () => {
    const catalog = loadB2bCatalog();
    assert.ok(catalog.templates.some((t) => t.id === "convention_cadre"));
  });

  it("résout les params et produit du HTML", () => {
    const template = loadB2bCatalog().templates[0];
    const params = resolveB2bParams(template.id, {
      ...template.defaultParams,
      contractDate: "2026-03-01",
      partyALegalName: "Garage Test",
      partyBLegalName: "LSMD Test",
      partyARepresentativeName: "Alice",
      partyBRepresentativeName: "Bob",
      sectorLabel: "Automobile",
      lineItemsBlock: "- ligne test",
      packageTotal: 1000,
    });
    const html = renderB2bAgreementDocument(template.id, params);
    assert.ok(html.includes("Garage Test"));
    assert.ok(html.includes("LSMD Test"));
    const preview = previewB2bBody(template.id, params);
    assert.ok(preview.includes("Facturation"));
  });
});

describe("b2b offerings", () => {
  it("somme les lignes", () => {
    const lines = [
      { kind: "cabinet_sector" as const, id: "1", label: "A", unitPrice: 100, quantity: 2 },
      { kind: "org_catalog" as const, id: "2", offeringId: "2", label: "B", unitPrice: 50, quantity: 1 },
    ];
    assert.equal(sumSelectedOfferings(lines), 250);
    assert.ok(formatLineItemsBlock(lines).includes("200 USD"));
  });
});

describe("b2b reference", () => {
  it("génère une référence unique", () => {
    const a = newB2bReference();
    const b = newB2bReference();
    assert.match(a, /^B2B-/);
    assert.notEqual(a, b);
  });
});