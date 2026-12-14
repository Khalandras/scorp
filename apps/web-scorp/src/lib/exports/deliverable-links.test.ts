import test from "node:test";
import assert from "node:assert/strict";
import { scorpMediaRelativeFromStorageKey } from "@/lib/storage/scorp-storage";
import { hostedAssetAbsoluteUrl } from "@/lib/hosted-asset/hosted-asset-url";

const CONTRACT_FICHE_STACKED = /^contracts\/[a-z0-9]+\/fiche\/sheet-stacked\.jpg$/i;
const CONTRACT_FULL_STACKED = /^contracts\/[a-z0-9]+\/full\/sheet-stacked\.jpg$/i;
const B2B_FULL_STACKED = /^b2b\/[a-z0-9]+\/full\/sheet-stacked\.jpg$/i;

function isContractOrB2bStackedHostedPath(relative: string): boolean {
  return (
    CONTRACT_FICHE_STACKED.test(relative) ||
    CONTRACT_FULL_STACKED.test(relative) ||
    B2B_FULL_STACKED.test(relative)
  );
}

test("chemins CDI fiche et full empilés reconnus pour alias imprimante", () => {
  const fiche = scorpMediaRelativeFromStorageKey("local:contracts/cmabc123/fiche/sheet-stacked.jpg");
  const full = scorpMediaRelativeFromStorageKey("local:contracts/cmabc123/full/sheet-stacked.jpg");
  assert.ok(isContractOrB2bStackedHostedPath(fiche));
  assert.ok(isContractOrB2bStackedHostedPath(full));
});

test("chemin B2B empilé reconnu pour alias imprimante", () => {
  const rel = scorpMediaRelativeFromStorageKey("local:b2b/cmb2bxyz/full/sheet-stacked.jpg");
  assert.ok(isContractOrB2bStackedHostedPath(rel));
});

test("hostedAssetAbsoluteUrl forme URL imprimante courte", () => {
  assert.equal(
    hostedAssetAbsoluteUrl("hosted123", "https://scorp.example"),
    "https://scorp.example/api/public/hosted/hosted123",
  );
});