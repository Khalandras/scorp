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
  it("catalogue valide avec 14 actes et phase civil_contentieux", () => {
    const catalog = loadLegalActCatalog();
    assert.equal(catalog.templates.length, 14);
    const ids = new Set(listLegalActTemplates().map((t) => t.id));
    assert.ok(ids.has("chronologie_factuelle"));
    assert.ok(ids.has("declaration_client"));
    assert.ok(ids.has("pg_prise_en_charge_communication"));
    assert.ok(ids.has("memoire_defense"));
    assert.ok(ids.has("mise_en_demeure_civile"));
    assert.ok(ids.has("ecrit_libre"));

    const phases = [
      "client_faits",
      "urgence_parquet",
      "juge_audience",
      "voies_constitutionnelles",
      "civil_contentieux",
    ] as const;
    for (const phase of phases) {
      assert.ok(listTemplatesByPhase(phase).length >= 1, phase);
    }

    for (const t of listLegalActTemplates()) {
      assert.ok(t.summary.length > 0);
      assert.ok(t.guidanceTip.length > 0);
      assert.ok(Array.isArray(t.articleBadges));
      const merged = mergeLegalActParams(t.id, {});
      assert.ok(merged !== null && typeof merged === "object");
      getLegalActTemplate(t.id);
    }
  });
});