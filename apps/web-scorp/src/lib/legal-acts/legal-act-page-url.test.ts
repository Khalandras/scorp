import test from "node:test";
import assert from "node:assert/strict";
import {
  isInternalLegalActMediaOrigin,
  normalizeLegalActPageUrl,
  isLegalActJpegUrlSameOrigin,
} from "@/lib/legal-acts/legal-act-page-url";

test("isInternalLegalActMediaOrigin localhost et port interne", () => {
  assert.equal(isInternalLegalActMediaOrigin("http://localhost:3017"), true);
  assert.equal(isInternalLegalActMediaOrigin("https://scorp.khalandras.eu"), false);
});

test("normalizeLegalActPageUrl remplace origin interne", () => {
  const raw =
    "http://localhost:3017/api/portal/legal-acts/a/pages/0/jpeg?rev=1";
  const fixed = normalizeLegalActPageUrl(raw, "https://scorp.khalandras.eu");
  assert.equal(
    fixed,
    "https://scorp.khalandras.eu/api/portal/legal-acts/a/pages/0/jpeg?rev=1",
  );
});

test("isLegalActJpegUrlSameOrigin false pour localhost", () => {
  assert.equal(
    isLegalActJpegUrlSameOrigin(
      "http://localhost:3017/api/x",
      "https://scorp.khalandras.eu",
    ),
    false,
  );
  assert.equal(
    isLegalActJpegUrlSameOrigin(
      "https://scorp.khalandras.eu/api/x",
      "https://scorp.khalandras.eu",
    ),
    true,
  );
});