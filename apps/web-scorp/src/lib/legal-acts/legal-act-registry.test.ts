import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  listLegalActTemplates,
  listTemplatesByPhase,
  loadLegalActCatalog,
  getLegalActTemplate,
} from "@/lib/legal-acts/legal-act-registry";
import { mergeLegalActParams } from "@/lib/legal-acts/legal-act-params";

describe("legal-act-registry", () => {
  it("catalogue valide avec 12 actes et 4 phases", () => {
    const catalog = loadLegalActCatalog();
    assert.equal(catalog.templates.length, 12);
    const ids = new Set(listLegalActTemplates().map((t) => t.id));
    assert.ok(ids.has("chronologie_factuelle"));
    assert.ok(ids.has("declaration_client"));
    assert.ok(ids.has("pg_prise_en_charge_communication"));
    assert.ok(ids.has("memoire_defense"));

    const phases = ["client_faits", "urgence_parquet", "juge_audience", "voies_constitutionnelles"] as const;
    for (const phase of phases) {
      assert.ok(listTemplatesByPhase(phase).length >= 1, phase);
    }

    for (const t of listLegalActTemplates()) {
      const merged = mergeLegalActParams(t.id, {});
      assert.ok(merged !== null && typeof merged === "object");
      getLegalActTemplate(t.id);
    }
  });
});