import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { expandProcedureActBody } from "@/lib/legal-acts/legal-act-expand";
import { buildLegalBasisBlock } from "@/lib/legal-acts/legal-act-legal-basis";

describe("legal-act-expand", () => {
  it("buildLegalBasisBlock agrège les modules cochés", () => {
    const html = buildLegalBasisBlock("mise_en_demeure_42", {
      modules: { const_42: true, proc_191: true },
      legalCorpusKey: "seven-wl-thomas",
    });
    assert.match(html, /Visa des textes/);
    assert.match(html, /legal-ref/);
  });

  it("mise_en_demeure_civile expose mode et délai", () => {
    const body = expandProcedureActBody("mise_en_demeure_civile", {
      civilMode: "paiement",
      amountDue: "12 500 $",
      ultimateDeadline: "48h",
      factsSummary: "Facture impayée depuis mars.",
    });
    assert.match(body, /12 500/);
    assert.match(body, /48 heures/);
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

  it("ecrit_libre formate le corps libre", () => {
    const body = expandProcedureActBody("ecrit_libre", {
      bodyFree: "Premier paragraphe.\n\nDeuxième ligne.",
    });
    assert.match(body, /Premier paragraphe/);
    assert.match(body, /Deuxième ligne/);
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