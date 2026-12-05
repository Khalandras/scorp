import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { contractsContentRoot } from "@/lib/contracts/paths";

describe("contractsContentRoot", () => {
  const saved = { a: "", b: "" };

  beforeEach(() => {
    saved.a = process.env.SCORP_CONTRACTS_CONTENT_ROOT ?? "";
    saved.b = process.env.KHALANDRAS_SCORP_CONTENT_ROOT ?? "";
  });

  afterEach(() => {
    if (saved.a) process.env.SCORP_CONTRACTS_CONTENT_ROOT = saved.a;
    else delete process.env.SCORP_CONTRACTS_CONTENT_ROOT;
    if (saved.b) process.env.KHALANDRAS_SCORP_CONTENT_ROOT = saved.b;
    else delete process.env.KHALANDRAS_SCORP_CONTENT_ROOT;
  });

  it("priorise SCORP_CONTRACTS_CONTENT_ROOT", () => {
    const repoRoot = path.resolve(import.meta.dirname, "../../../../../..");
    const contracts = path.join(repoRoot, "content/scorp-law/contracts");
    if (!fs.existsSync(path.join(contracts, "grille.json"))) {
      return;
    }
    process.env.SCORP_CONTRACTS_CONTENT_ROOT = contracts;
    assert.equal(contractsContentRoot(), contracts);
  });
});