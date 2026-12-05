import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { filterEmployerOrgs } from "@/lib/portal/filter-orgs-locally";

describe("filterEmployerOrgs", () => {
  const orgs = [
    { id: "1", displayName: "Humane Labs", legalName: "Humane Labs SA" },
    { id: "2", displayName: "Maze Bank", legalName: "Maze Bank Corp" },
  ];

  it("retourne tout si needle vide", () => {
    assert.equal(filterEmployerOrgs(orgs, "").length, 2);
    assert.equal(filterEmployerOrgs(orgs, "  ").length, 2);
  });

  it("filtre sur displayName ou legalName", () => {
    assert.deepEqual(
      filterEmployerOrgs(orgs, "humane").map((o) => o.id),
      ["1"],
    );
    assert.deepEqual(
      filterEmployerOrgs(orgs, "CORP").map((o) => o.id),
      ["2"],
    );
  });
});