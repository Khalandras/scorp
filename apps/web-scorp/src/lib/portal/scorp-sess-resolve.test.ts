import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { pickScorpAuthPayload } from "@/lib/portal/scorp-sess-resolve";

describe("pickScorpAuthPayload", () => {
  it("préfère le jeton porté avec ledgerGate", () => {
    const cookie = { sub: "u1", ledgerGate: false };
    const carried = { sub: "u1", ledgerGate: true };
    const picked = pickScorpAuthPayload(cookie, carried);
    assert.equal(picked?.ledgerGate, true);
  });

  it("préfère le cookie si jeton porté sans cef ni ledgerGate", () => {
    const cookie = { sub: "u1", siteRole: "ASSISTANT" };
    const carried = { sub: "u1", siteRole: "VISITOR" };
    assert.equal(pickScorpAuthPayload(cookie, carried), cookie);
  });

  it("retombe sur cookie si pas de jeton porté", () => {
    const cookie = { sub: "u1" };
    assert.deepEqual(pickScorpAuthPayload(cookie, null), cookie);
  });
});