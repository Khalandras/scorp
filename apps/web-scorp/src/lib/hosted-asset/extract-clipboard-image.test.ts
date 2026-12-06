import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeClipboardImageFile,
  readHostedAssetIdFromDataTransfer,
} from "@/lib/hosted-asset/extract-clipboard-image";

describe("normalizeClipboardImageFile", () => {
  it("laisse un png typé inchangé", () => {
    const f = new File([Uint8Array.of(1, 2, 3)], "a.png", { type: "image/png" });
    const n = normalizeClipboardImageFile(f);
    assert.equal(n.type, "image/png");
    assert.equal(n.name, "a.png");
  });

  it("ajoute image/png si type vide", () => {
    const f = new File([Uint8Array.of(1, 2, 3)], "paste.png", { type: "" });
    const n = normalizeClipboardImageFile(f);
    assert.equal(n.type, "image/png");
  });
});

describe("readHostedAssetIdFromDataTransfer", () => {
  it("lit le mime custom", () => {
    const data = {
      getData: (t: string) =>
        t === "application/x-hosted-asset-id" ? "cmxabc123" : "",
    } as unknown as DataTransfer;
    assert.equal(readHostedAssetIdFromDataTransfer(data), "cmxabc123");
  });

  it("refuse id invalide", () => {
    const data = { getData: () => "../evil" } as unknown as DataTransfer;
    assert.equal(readHostedAssetIdFromDataTransfer(data), null);
  });
});