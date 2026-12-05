import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  COMMIS_BAREME_QUERY,
  defaultCommisBaremeAmounts,
  parseCommisBaremeFromSearchParams,
  resolveCommisBaremeAmounts,
} from "@/lib/commis/commis-bareme";

describe("commis-bareme", () => {
  it("défaut depuis honoraires", () => {
    const d = defaultCommisBaremeAmounts();
    assert.equal(d.comparution, 5000);
    assert.equal(d.plea, 3000);
    assert.equal(d.proces, 10000);
  });

  it("fusion partielle", () => {
    const r = resolveCommisBaremeAmounts({ plea: 4000 });
    assert.equal(r.plea, 4000);
    assert.equal(r.comparution, 5000);
  });

  it("parse query personnalisée", () => {
    const { amounts, customized } = parseCommisBaremeFromSearchParams({
      [COMMIS_BAREME_QUERY.plea]: "3500",
    });
    assert.equal(customized, true);
    assert.equal(amounts.plea, 3500);
    assert.equal(amounts.comparution, 5000);
  });

  it("ignore query invalide", () => {
    const { customized } = parseCommisBaremeFromSearchParams({
      [COMMIS_BAREME_QUERY.comparution]: "abc",
    });
    assert.equal(customized, false);
  });
});