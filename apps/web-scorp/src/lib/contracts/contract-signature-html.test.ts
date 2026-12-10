import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  cssFontFamily,
  renderTypographicSignature,
  signatureInlineStyle,
} from "@/lib/contracts/contract-signature-html";

describe("contract signature html", () => {
  it("cssFontFamily utilise des guillemets simples", () => {
    assert.equal(cssFontFamily("Dancing Script"), "'Dancing Script', cursive");
    assert.equal(cssFontFamily("Caveat"), "'Caveat', cursive");
  });

  it("renderTypographicSignature ne casse pas l attribut style", () => {
    const font = cssFontFamily("Dancing Script");
    const html = renderTypographicSignature("Jean Dupont", font, {
      contractId: "cltest",
      role: "employee",
    });
    assert.ok(!html.includes('style="font-family:"'));
    assert.ok(html.includes("font-family:'Dancing Script', cursive"));
    assert.ok(html.includes("signature-script"));
  });

  it("signatureInlineStyle concatène font et rotation", () => {
    const style = signatureInlineStyle("'Caveat', cursive", -7);
    assert.equal(style, "font-family:'Caveat', cursive;transform:rotate(-7deg)");
  });

  it("renderTypographicSignature accepte un titre griffe via bloc composite", () => {
    const font = cssFontFamily("Caveat");
    const sig = renderTypographicSignature("Maître Alan", font);
    assert.ok(sig.includes("Maître Alan"));
  });
});