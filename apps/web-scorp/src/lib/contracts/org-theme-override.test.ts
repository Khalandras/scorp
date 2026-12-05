import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateOrgThemeOverride } from "@/lib/contracts/org-theme-override";

describe("validateOrgThemeOverride", () => {
  it("refuse paper et ink", () => {
    const r = validateOrgThemeOverride({ colors: { paper: "#000000" } });
    assert.equal(r.ok, false);
  });

  it("accepte hideCabinetHud et brand", () => {
    const r = validateOrgThemeOverride({
      hideCabinetHud: true,
      brand: { sealText: "Sous-titre" },
    });
    assert.equal(r.ok, true);
    if (r.ok) {
      assert.equal(r.value.hideCabinetHud, true);
      assert.equal(r.value.brand?.sealText, "Sous-titre");
    }
  });
});