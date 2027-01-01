import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  clearLoginFailures,
  isLoginBlocked,
  loginClientIp,
  recordLoginFailure,
} from "@/lib/portal/login-failure-limit";

const T0 = 1_000_000;
const WINDOW = 15 * 60 * 1000;

describe("login-failure-limit", () => {
  it("bloque après 10 échecs, pour cette adresse seulement, puis se libère", () => {
    for (let i = 0; i < 9; i += 1) recordLoginFailure("1.1.1.1", "zachary", T0);
    assert.equal(isLoginBlocked("1.1.1.1", "zachary", T0), false);
    recordLoginFailure("1.1.1.1", "zachary", T0);
    assert.equal(isLoginBlocked("1.1.1.1", "ZACHARY ", T0), true);
    assert.equal(isLoginBlocked("2.2.2.2", "zachary", T0), false);
    assert.equal(isLoginBlocked("1.1.1.1", "zachary", T0 + WINDOW), false);
  });

  it("bloque une adresse qui essaie beaucoup d'identifiants", () => {
    for (let i = 0; i < 40; i += 1) recordLoginFailure("3.3.3.3", `compte${i}`, T0);
    assert.equal(isLoginBlocked("3.3.3.3", "nouveau", T0), true);
  });

  it("une connexion réussie remet le compteur de l'identifiant à zéro", () => {
    for (let i = 0; i < 10; i += 1) recordLoginFailure("4.4.4.4", "lazarus", T0);
    clearLoginFailures("4.4.4.4", "lazarus");
    assert.equal(isLoginBlocked("4.4.4.4", "lazarus", T0), false);
  });

  it("ignore le premier maillon falsifiable de x-forwarded-for", () => {
    assert.equal(loginClientIp(new Headers({ "x-forwarded-for": "9.9.9.9, 5.5.5.5" })), "5.5.5.5");
    assert.equal(
      loginClientIp(new Headers({ "cf-connecting-ip": "6.6.6.6", "x-forwarded-for": "9.9.9.9" })),
      "6.6.6.6",
    );
  });
});
