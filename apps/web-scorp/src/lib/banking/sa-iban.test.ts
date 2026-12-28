import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatSaIbanDisplay,
  isValidSaIban,
  maskSaIbanDisplay,
  normalizeSaIban,
  parseSaIbanInput,
} from "@/lib/banking/sa-iban";

describe("sa-iban", () => {
  it("normalise et valide LS76 9659 9043", () => {
    const n = normalizeSaIban("LS76 9659 9043");
    assert.equal(n, "LS7696599043");
    assert.equal(isValidSaIban(n), true);
    assert.equal(formatSaIbanDisplay(n), "LS76 9659 9043");
    assert.equal(maskSaIbanDisplay(n), "LS76 •••• 9043");
  });

  it("refuse format trop court", () => {
    assert.ok(parseSaIbanInput("LS769659").error);
    assert.equal(parseSaIbanInput("").normalized, null);
  });
});