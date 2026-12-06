import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isAllowedScorpMediaRelativePath } from "@/lib/storage/scorp-storage";

describe("isAllowedScorpMediaRelativePath hosted", () => {
  it("autorise hosted cuid png", () => {
    assert.equal(
      isAllowedScorpMediaRelativePath("hosted/cmxbbdmq00001hosiqm3vwg5o.png"),
      true,
    );
  });

  it("refuse chemin hosted hors id.ext", () => {
    assert.equal(isAllowedScorpMediaRelativePath("hosted/foo/bar.png"), false);
  });

  it("refuse extension hors whitelist", () => {
    assert.equal(isAllowedScorpMediaRelativePath("hosted/cmxbbdmq00001hosiqm3vwg5o.exe"), false);
  });
});