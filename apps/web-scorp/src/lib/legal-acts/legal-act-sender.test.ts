import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mergeLegalActParams } from "@/lib/legal-acts/legal-act-params";
import { listLegalActTemplates } from "@/lib/legal-acts/legal-act-registry";
import { renderProcedureActHtml } from "@/lib/legal-acts/legal-act-render";
import { hasFreeSender, legalActPublishIssue } from "@/lib/legal-acts/legal-act-sender";

const KEY = "mise_en_demeure_civile";
const render = (templateKey: string, extra: Record<string, unknown>) =>
  renderProcedureActHtml({ templateKey, params: mergeLegalActParams(templateKey, extra) });

describe("expéditeur libre", () => {
  it("le catalogue propose l'expéditeur sur les seuls modèles concernés", () => {
    for (const t of listLegalActTemplates()) {
      const fields = t.fieldGroups.flatMap((g) => g.fields);
      assert.equal(fields.includes("senderMode"), hasFreeSender(t.id), t.id);
    }
  });

  it("sans client, le cabinet est l'expéditeur", () => {
    const html = render(KEY, { recipientLabel: "Société Exemple" });
    assert.match(html, /Expéditeur : Cabinet S·CORP\./);
    assert.doesNotMatch(html, /Client :/);
  });

  it("nomme la personne représentée, échappée", () => {
    const html = render(KEY, { senderMode: "represente", clientDisplayName: "Jane <b>" });
    assert.match(html, /Pour le compte de : Jane &lt;b&gt;/);
  });

  it("les autres modèles gardent la ligne client, omise si vide", () => {
    assert.match(render("declaration_client", { clientDisplayName: "Jane" }), /Client : Jane/);
    assert.doesNotMatch(render("declaration_client", {}), /Client :/);
  });

  it("échappe le dispositif", () => {
    const html = render(KEY, { dispositif: "<img src=x onerror=alert(1)>" });
    assert.doesNotMatch(html, /<img src=x/);
    assert.match(html, /&lt;img src=x/);
  });

  it("bloque la publication sans destinataire ou sans personne représentée", () => {
    const issue = (p: Record<string, unknown>) => legalActPublishIssue(KEY, mergeLegalActParams(KEY, p));
    assert.equal(issue({ recipientLabel: "  " }), "missing_recipient");
    assert.equal(issue({ recipientLabel: "X", senderMode: "represente" }), "missing_sender");
    assert.equal(issue({ recipientLabel: "X" }), null);
    assert.equal(legalActPublishIssue("chronologie_factuelle", {}), null);
  });
});
