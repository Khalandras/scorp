import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  HOSTED_IMAGE_MAX_BYTES,
  validateHostedImageBuffer,
} from "@/lib/hosted-asset/validate-hosted-image";
import { assertSafeImageUrl, isBlockedFetchHostname } from "@/lib/hosted-asset/fetch-image-from-url";
import { hostedAssetPublicPath, hostedAssetAbsoluteUrl } from "@/lib/hosted-asset/hosted-asset-url";

describe("validateHostedImageBuffer", () => {
  it("accepte png", () => {
    const r = validateHostedImageBuffer(Buffer.from([1, 2, 3]), "image/png");
    assert.equal(r.ok, true);
    if (r.ok) assert.equal(r.mimeType, "image/png");
  });

  it("refuse taille", () => {
    const big = Buffer.alloc(HOSTED_IMAGE_MAX_BYTES + 1);
    const r = validateHostedImageBuffer(big, "image/jpeg");
    assert.equal(r.ok, false);
  });
});

describe("fetch URL safety", () => {
  it("bloque localhost", () => {
    assert.equal(isBlockedFetchHostname("127.0.0.1"), true);
    const r = assertSafeImageUrl("http://127.0.0.1/x.png");
    assert.ok("error" in r);
  });

  it("exige https", () => {
    const r = assertSafeImageUrl("https://example.com/a.png");
    assert.ok(r instanceof URL);
  });
});

describe("hostedAssetPublicPath", () => {
  it("forme chemin API", () => {
    assert.equal(hostedAssetPublicPath("abc"), "/api/public/hosted/abc");
    assert.match(hostedAssetAbsoluteUrl("abc", "https://scorp.test"), /^https:\/\/scorp\.test\/api\/public\/hosted\/abc$/);
  });
});