import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { diffLedgerGraphPulse } from "./graph-live-diff";
import type { LedgerGraphPayload } from "./ledger-graph";

const base = (): LedgerGraphPayload => ({
  nodes: [{ id: "person:a", kind: "person", label: "A", heat: 1, meta: {} }],
  links: [
    {
      id: "e1",
      source: "person:a",
      target: "person:b",
      weight: 1,
      category: "OBSERVATION",
      certainty: "CONFIRMED",
      alertLevel: "NONE",
      observationCount: 1,
    },
  ],
  truncated: false,
  focusId: null,
});

describe("diffLedgerGraphPulse", () => {
  it("ignore le premier chargement", () => {
    const next = base();
    assert.deepEqual(diffLedgerGraphPulse(null, next), {
      createdNodeKeys: [],
      createdLinkIds: [],
    });
  });

  it("détecte nœuds et arêtes nouveaux", () => {
    const prev = base();
    const next: LedgerGraphPayload = {
      ...prev,
      nodes: [
        ...prev.nodes,
        { id: "person:b", kind: "person", label: "B", heat: 1, meta: {} },
      ],
      links: [
        ...prev.links,
        {
          id: "e2",
          source: "person:a",
          target: "person:b",
          weight: 1,
          category: "FRIENDLY",
          certainty: "CONFIRMED",
          alertLevel: "NONE",
          observationCount: 1,
        },
      ],
    };
    const diff = diffLedgerGraphPulse(prev, next);
    assert.deepEqual(diff.createdNodeKeys, ["person:b"]);
    assert.deepEqual(diff.createdLinkIds, ["e2"]);
  });
});