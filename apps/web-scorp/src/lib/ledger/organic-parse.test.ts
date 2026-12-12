import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { FuzzyMatch } from "@/lib/ledger/ledger-fuzzy-match";
import { parseOrganicText } from "@/lib/ledger/organic-parse";
import type { LedgerNodeKind } from "@/lib/ledger/ledger-graph";
import { normalizePlate } from "@/lib/utils";

function mockDeps(options?: {
  plateId?: string;
  plateLabel?: string;
  personId?: string;
}) {
  const vehiclesByPlate = new Map<string, FuzzyMatch>();
  if (options?.plateId) {
    vehiclesByPlate.set(normalizePlate(options.plateLabel ?? "44 LS 9821"), {
      nodeKey: `vehicle:${options.plateId}`,
      kind: "vehicle",
      label: options.plateLabel ?? "44 LS 9821",
      score: 0.95,
    });
  }
  return {
    matchEntity: async (raw: string, kindHint?: LedgerNodeKind): Promise<FuzzyMatch | null> => {
      const norm = normalizePlate(raw);
      if (kindHint === "vehicle" || /[0-9]{2}/.test(norm)) {
        const hit = vehiclesByPlate.get(norm);
        if (hit) return hit;
      }
      if (kindHint === "person" || raw.includes("Zachary")) {
        if (raw.includes("Zachary") && options?.personId) {
          return {
            nodeKey: `person:${options.personId}`,
            kind: "person",
            label: "Zachary Sinclair",
            score: 0.95,
          };
        }
      }
      return null;
    },
    listVehicleCandidatesByLabel: async () => [
      { nodeKey: "vehicle:old-pigalle", label: "Pigalle noir" },
    ],
  };
}

describe("organic-parse", () => {
  it("phrase Zachary voiture pigalle noir au Cabinet", async () => {
    const r = await parseOrganicText(
      "J'ai vu Zachary Sinclair dans une voiture pigalle noir au Cabinet",
      mockDeps({ personId: "z1" }),
    );
    assert.ok(r.clauses.length >= 1);
    assert.ok(r.entities.some((e) => e.kind === "person"));
    assert.ok(r.entities.some((e) => e.kind === "vehicle" && /Pigalle/i.test(e.draftLabel)));
    assert.ok(r.entities.some((e) => e.kind === "place" && /Cabinet/i.test(e.draftLabel)));
    assert.equal(r.warnings.some((w) => w.includes("sans verbe")), false);
  });

  it("est dans une voiture pigalle noir au Cabinet", async () => {
    const r = await parseOrganicText(
      "Zachary Sinclair est dans une voiture pigalle noir au Cabinet",
      mockDeps({ personId: "z1" }),
    );
    assert.ok(r.links.length >= 1);
    assert.ok(r.clauses.some((c) => c.category === "VEHICLE_USE" || c.category === "OBSERVATION"));
  });

  it("Pigalle sans plaque reste nouveau sans fusion auto", async () => {
    const r = await parseOrganicText("Zachary Sinclair en Pigalle noir", mockDeps());
    const v = r.entities.filter((e) => e.kind === "vehicle");
    assert.equal(v.length, 1);
    assert.equal(v[0]!.ref, "new");
    assert.equal(v[0]!.status, "new_no_plate");
    assert.ok(v[0]!.mergeCandidates?.length);
  });

  it("deux mentions Pigalle sans plaque dans deux parses distincts", async () => {
    const a = await parseOrganicText("Pigalle noir stationné", mockDeps());
    const b = await parseOrganicText("autre Pigalle noir", mockDeps());
    assert.equal(a.entities[0]?.ref, "new");
    assert.equal(b.entities[0]?.ref, "new");
  });

  it("plaque identique raccroche existant", async () => {
    const r = await parseOrganicText("Marcus conduit la 44 LS 9821", mockDeps({ plateId: "vplate", plateLabel: "44 LS 9821" }));
    const v = r.entities.find((e) => e.kind === "vehicle");
    assert.equal(v?.ref, "existing");
    assert.equal(v?.id, "vplate");
  });

  it("phrase télégraphique avec virgules", async () => {
    const r = await parseOrganicText("Zachary Sinclair, Pigalle noir, devant le Cabinet", mockDeps());
    assert.ok(r.links.length >= 1);
    assert.equal(r.warnings.some((w) => /Clause sans verbe/i.test(w)), false);
  });
});