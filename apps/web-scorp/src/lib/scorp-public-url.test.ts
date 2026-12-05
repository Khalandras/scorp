import test from "node:test";
import assert from "node:assert/strict";
import { scorpPublicBaseUrl } from "@/lib/scorp-public-url";

test("scorpPublicBaseUrl utilise base explicite", () => {
  assert.equal(scorpPublicBaseUrl("https://scorp.khalandras.eu/"), "https://scorp.khalandras.eu");
});

test("scorpPublicBaseUrl fallback marque", () => {
  const prev = process.env.SCORP_PUBLIC_URL;
  const prevPub = process.env.PUBLIC_SITE_URL;
  delete process.env.SCORP_PUBLIC_URL;
  delete process.env.PUBLIC_SITE_URL;
  delete process.env.NEXT_PUBLIC_SITE_URL;
  try {
    assert.match(scorpPublicBaseUrl(), /^https:\/\/scorp\./);
  } finally {
    if (prev !== undefined) process.env.SCORP_PUBLIC_URL = prev;
    if (prevPub !== undefined) process.env.PUBLIC_SITE_URL = prevPub;
  }
});