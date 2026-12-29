import assert from "node:assert/strict";
import test from "node:test";
import {
  cefLoginPostLandMode,
  cefLoginPostLandModeEnvKey,
} from "@/lib/portal/cef-login-post-land-mode";

const KEY = cefLoginPostLandModeEnvKey();

test("cefLoginPostLandMode défaut hop", () => {
  const prev = process.env[KEY];
  delete process.env[KEY];
  try {
    assert.equal(cefLoginPostLandMode(), "hop");
  } finally {
    if (prev === undefined) delete process.env[KEY];
    else process.env[KEY] = prev;
  }
});

test("cefLoginPostLandMode 303", () => {
  const prev = process.env[KEY];
  process.env[KEY] = "303";
  try {
    assert.equal(cefLoginPostLandMode(), "303");
  } finally {
    if (prev === undefined) delete process.env[KEY];
    else process.env[KEY] = prev;
  }
});