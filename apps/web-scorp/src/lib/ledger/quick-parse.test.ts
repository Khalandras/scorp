import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseQuickParseText } from "@/lib/ledger/quick-parse";
import type { LedgerEdgeCategory } from "@/lib/ledger/ledger-edge-types";

const PHRASE_SAMPLES: { text: string; category: LedgerEdgeCategory }[] = [
  { text: "Marcus conduit la 82ABC123", category: "VEHICLE_USE" },
  { text: "Jean conduit une Sultan", category: "VEHICLE_USE" },
  { text: "Sara roule en Baller", category: "VEHICLE_USE" },
  { text: "Paul est au volant de la Kuruma", category: "VEHICLE_USE" },
  { text: "Tom utilise la Buffalo", category: "VEHICLE_USE" },
  { text: "Marcus possède la 44YYZO78", category: "PROPERTY" },
  { text: "Anna propriétaire de la Oracle", category: "PROPERTY" },
  { text: "Viktor a acheté une Kamacho", category: "PROPERTY" },
  { text: "Marcus vu au Vespucci", category: "LOCATION" },
  { text: "Jean repéré à Grove Street", category: "LOCATION" },
  { text: "Léa aperçu à Legion Square", category: "LOCATION" },
  { text: "Nina habite à Sandy Shores", category: "LOCATION" },
  { text: "Rico QG à Davis", category: "LOCATION" },
  { text: "Marcus membre du Ballas", category: "MEMBERSHIP" },
  { text: "Sam employé de Los Santos Customs", category: "MEMBERSHIP" },
  { text: "Vince affilié à la mafia", category: "MEMBERSHIP" },
  { text: "Dre dirige les Families", category: "HIERARCHY" },
  { text: "Cesar chef de la organisation", category: "HIERARCHY" },
  { text: "Marcus frère de Paul", category: "FAMILY" },
  { text: "Jim cousin de Vlad", category: "FAMILY" },
  { text: "Sara en couple avec Tommy", category: "ROMANTIC" },
  { text: "Laura marié à Wayne", category: "ROMANTIC" },
  { text: "Tom ami avec Clyde", category: "FRIENDLY" },
  { text: "Rico allié à Dmitri", category: "FRIENDLY" },
  { text: "Jean rival de Marcus", category: "RIVALRY" },
  { text: "Vlad ennemi de Paul", category: "RIVALRY" },
  { text: "Wayne doit de l'argent à Clyde", category: "FINANCIAL" },
  { text: "Clyde associé à Rico", category: "FINANCIAL" },
  { text: "Marcus avocat de Martin", category: "CLIENT_DEFENSE" },
  { text: "Claire défendu par le cabinet", category: "CLIENT_DEFENSE" },
  { text: "Jules informateur de la police", category: "OBSERVATION" },
  { text: "Marcus conduit la 82ABC123, Marcus vu au Vespucci", category: "VEHICLE_USE" },
];

describe("quick-parse", () => {
  it("expose entities dédupliquées sur phrase composite", async () => {
    const r = await parseQuickParseText(
      "K. Vance utilise la 44LS9821, aperçu aux Quais sud avec L. Mercer du groupe Veille sud",
    );
    assert.ok(r.entities.length >= 2);
    assert.ok(r.clauses.length >= 1);
  });
  for (const sample of PHRASE_SAMPLES) {
    it(`détecte ${sample.category} · ${sample.text.slice(0, 36)}`, async () => {
      const r = await parseQuickParseText(sample.text);
      assert.ok(
        r.clauses.some((c) => c.category === sample.category),
        `attendu ${sample.category}, reçu ${r.clauses.map((c) => c.category).join(",")}`,
      );
    });
  }
});