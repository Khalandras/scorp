import assert from "node:assert/strict";
import fs from "node:fs";
import { describe, it } from "node:test";
import { ACT_BASE_REFS, MODULE_ARTICLE_REFS } from "@/lib/legal-acts/legal-act-article-map";
import { LEGAL_ACT_CHECKLISTS } from "@/lib/legal-acts/legal-act-checklists";
import { formatActDate, legalActReference } from "@/lib/legal-acts/legal-act-date";
import { expandProcedureActBody } from "@/lib/legal-acts/legal-act-expand";
import { mergeLegalActParams } from "@/lib/legal-acts/legal-act-params";
import { loadLegalActCatalog } from "@/lib/legal-acts/legal-act-registry";
import { resolveLegalArticles } from "@/lib/legal-acts/resolve-legal-articles";

const body = (key: string, p: Record<string, unknown> = {}) =>
  expandProcedureActBody(key, mergeLegalActParams(key, p));

const corpus = JSON.parse(
  fs.readFileSync("../../content/scorp-law/legal/seven-wl/articles.json", "utf8"),
) as { corpusKey: string; workKey: string; reference: string; body: string }[];
const WORK = { Const: "seven-constitution", Proc: "seven-code-procedure-criminelle" };

/** Vérifie chaque « Proc. 120-3 » ou « Const. 35-36 » écrit en dur : article, puis alinéa ou plage. */
function assertCitationsExist(text: string) {
  for (const m of text.matchAll(/(Const|Proc)\. ((?:\d+(?:-\d+)?(?:, | et )?)+)/g)) {
    const work = WORK[m[1] as keyof typeof WORK];
    const find = (n: string) =>
      corpus.find((a) => a.corpusKey === "seven-wl-legacy" && a.workKey === work && a.reference === `Article ${n}`);
    for (const ref of m[2]!.match(/\d+(-\d+)?/g)!) {
      const [n, sub] = ref.split("-") as [string, string?];
      const article = find(n);
      assert.ok(article, `${m[1]}. ${ref}`);
      if (!sub) continue;
      const isRange = Number(sub) > Number(n);
      assert.ok(isRange ? find(sub) : article.body.includes(ref), `${m[1]}. ${ref}`);
    }
  }
}

describe("visa des textes", () => {
  it("chaque renvoi existe dans le corpus", () => {
    for (const actKey of Object.keys(ACT_BASE_REFS)) {
      const activeModules = Object.fromEntries(Object.keys(MODULE_ARTICLE_REFS).map((k) => [k, true]));
      for (const a of resolveLegalArticles({ corpusKey: "seven-wl-legacy", actKey, activeModules })) {
        assert.doesNotMatch(a.title, /non indexée|brouillon/, `${actKey} ${a.ref}`);
      }
    }
  });

  it("cite la procédure, pas l'article de même numéro de la Constitution", () => {
    const titles = (actKey: string) =>
      resolveLegalArticles({ corpusKey: "seven-wl-legacy", actKey, activeModules: {} }).map((a) => `${a.ref} ${a.title}`);
    assert.ok(titles("memoire_defense").includes("Proc. art. 185 Débat contradictoire"));
    assert.ok(titles("habeas_retention").includes("Proc. art. 219 Habeas corpus"));
  });

  it("ne reprend que les alinéas choisis", () => {
    const [article] = resolveLegalArticles({
      corpusKey: "seven-wl-legacy",
      actKey: "memoire_defense",
      activeModules: {},
    });
    assert.match(article!.bodyHtml, /^<p><strong>185-3<\/strong> La défense peut contester/);
    assert.doesNotMatch(article!.bodyHtml, /185-[124]/);
  });

  it("les articles cités dans le corps des actes et les listes existent", () => {
    assertCitationsExist(Object.values(LEGAL_ACT_CHECKLISTS).flatMap(Object.values).join("\n"));
    for (const t of loadLegalActCatalog().templates) {
      assertCitationsExist(body(t.id));
    }
  });
});

describe("modèles étoffés", () => {
  it("mise en demeure : pièces cochées et libres, délai", () => {
    const html = body("mise_en_demeure_42", {
      requestedPieces: { registre: true },
      requestedPiecesFree: "Vidéo du poste\n\n<b>Photos</b>",
      deadlineHours: "24",
    });
    assert.match(html, /Registre de rétention/);
    assert.match(html, /<li>Vidéo du poste<\/li><li>&lt;b&gt;Photos/);
    assert.match(html, /24 heures/);
  });

  it("mémoire : sections vides omises et numérotation continue", () => {
    const html = body("memoire_defense", {
      chargeDiscussions: [{ charge: "Vol", position: "requalification", argument: "Absence d'intention." }],
      mainRequests: { relaxe: true },
    });
    assert.match(html, /I\. Discussion des chefs/);
    assert.match(html, /Requalification demandée/);
    assert.match(html, /II\. Par ces motifs/);
    assert.doesNotMatch(html, /Exposé des faits/);
  });

  it("habeas corpus : mesure, motifs et demandes", () => {
    const html = body("habeas_retention", {
      detentionPlace: "Mission Row",
      detentionGrounds: { duree: true },
      detentionRequests: { liberation: true },
    });
    assert.match(html, /Lieu de rétention :<\/strong> Mission Row/);
    assert.match(html, /I\. Motifs de contestation/);
    assert.match(html, /II\. Demandes/);
  });

  it("biens saisis : tableau échappé, lignes vides omises", () => {
    const html = body("biens_mesures", { seizedAssets: [{ item: "<i>Berline</i>" }, { item: " " }] });
    assert.match(html, /&lt;i&gt;Berline/);
    assert.equal(html.match(/<tr>/g)?.length, 2);
  });

  it("date en français et référence stable", () => {
    assert.equal(formatActDate("2027-01-02"), "2 janvier 2027");
    assert.equal(formatActDate("2027-08-01"), "1er août 2027");
    assert.equal(formatActDate("hier"), "hier");
    assert.equal(legalActReference({ id: "cmabc123xyz", createdAt: new Date("2027-01-02") }), "SC-2027-123XYZ");
  });
});
