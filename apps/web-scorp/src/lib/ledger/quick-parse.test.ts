import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseQuickParseText } from "@/lib/ledger/quick-parse";
import type { LedgerEdgeCategory } from "@/lib/ledger/ledger-edge-types";

const SMOKE_SAMPLES: { text: string; category: LedgerEdgeCategory }[] = [
  { text: "Marcus conduit la 82ABC123", category: "VEHICLE_USE" },
  { text: "Jean conduit une Sultan", category: "VEHICLE_USE" },
  { text: "Marcus vu au Vespucci", category: "LOCATION" },
  { text: "Marcus membre du Ballas", category: "MEMBERSHIP" },
  { text: "Marcus frère de Paul", category: "FAMILY" },
];

describe("quick-parse", () => {
  it("expose entities dédupliquées sur phrase composite", async () => {
    const r = await parseQuickParseText(
      "K. Vance utilise la 44LS9821, aperçu aux Quais sud avec L. Mercer du groupe Veille sud",
    );
    assert.ok(r.entities.length >= 2);
    assert.ok(r.clauses.length >= 1);
    assert.ok(r.organicEntities?.length);
  });

  for (const sample of SMOKE_SAMPLES) {
    it(`détecte ${sample.category} · ${sample.text.slice(0, 36)}`, async () => {
      const r = await parseQuickParseText(sample.text);
      assert.ok(
        r.clauses.some((c) => c.category === sample.category),
        `attendu ${sample.category}, reçu ${r.clauses.map((c) => c.category).join(",")}`,
      );
    });
  }
});