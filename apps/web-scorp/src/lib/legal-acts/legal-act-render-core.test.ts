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
});