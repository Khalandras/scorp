import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildLegalBasisBlock, expandProcedureActBody } from "@/lib/legal-acts/legal-act-expand";

describe("legal-act-expand", () => {
  it("buildLegalBasisBlock agrège les modules cochés", () => {
    const html = buildLegalBasisBlock({ const_42: true, proc_191: true });
    assert.match(html, /Constitution arts\. 41-42/);
    assert.match(html, /191/);
  });

  it("chronologie_factuelle génère tableau et certification", () => {
    const body = expandProcedureActBody("chronologie_factuelle", {
      sequences: [
        {
          label: "Nuit du 1er janvier",
          entries: [{ time: "22h", place: "Vespucci", fact: "Appel reçu", tag: "TEL" }],
        },
      ],
      timeCertification: "approx",
    });
    assert.match(body, /Chronologie/);
    assert.match(body, /Vespucci/);
    assert.match(body, /approximatifs/);
  });

  it("declaration_client déni total et demandes numérotées", () => {
    const body = expandProcedureActBody("declaration_client", {
      denyAllFacts: true,
      numberedRequests: [{ text: "Communication du dossier PG." }],
    });
    assert.match(body, /ne reconnais aucun/);
    assert.match(body, /Communication du dossier/);
  });

  it("pg_prise_en_charge_communication expose 8 demandes", () => {
    const demands = Array.from({ length: 8 }, (_, i) => ({
      enabled: true,
      wording: `Demande test ${i + 1}`,
    }));
    const body = expandProcedureActBody("pg_prise_en_charge_communication", {
      demands,
      deadlineHours: "24",
    });
    assert.match(body, /Demande test 8/);
    assert.match(body, /24 heures/);
  });
});