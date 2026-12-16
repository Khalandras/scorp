import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderProcedureActHtmlFromBlocks } from "@/lib/legal-acts/legal-act-render-core";

describe("legal-act-render-core", () => {
  it("affiche le nom client échappé dans le HTML", () => {
    const html = renderProcedureActHtmlFromBlocks({
      templateKey: "chronologie_factuelle",
      template: {
        id: "chronologie_factuelle",
        documentTitle: "TEST",
      } as never,
      params: {
        clientDisplayName: "Valentina <test>",
        actDate: "2026-01-01",
        modules: {},
      },
      blocks: {
        headerMd: "<p>Client : {{clientDisplayName}}</p>",
        signaturesMd: "",
        bodyMd: "{{headerBlock}}",
        tamponUrl: "",
      },
      legalBasisOverride: "",
    });
    assert.match(html, /Valentina &lt;test&gt;/);
    assert.doesNotMatch(html, /<test>/);
  });

  it("affiche le filigrane et le titre acte pour ecrit_libre", () => {
    const html = renderProcedureActHtmlFromBlocks({
      templateKey: "ecrit_libre",
      template: {
        id: "ecrit_libre",
        documentTitle: "ÉCRIT DU CABINET",
      } as never,
      params: {
        clientDisplayName: "Client",
        actDate: "2026-12-16",
        watermarkEnabled: true,
        watermarkPreset: "confidentiel",
        modules: {},
      },
      blocks: {
        headerMd: "",
        signaturesMd: "",
        bodyMd: "<h1 class=\"doc-title\">{{documentTitle}}</h1><div class=\"body\">x</div>",
        tamponUrl: "",
      },
      legalBasisOverride: "",
      actTitle: "Mise en demeure",
    });
    assert.match(html, /act-watermark/);
    assert.match(html, /CONFIDENTIEL/);
    assert.match(html, /Mise en demeure/);
  });
});