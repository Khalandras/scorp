import test from "node:test";
import assert from "node:assert/strict";
import { scorpMediaRelativeFromStorageKey } from "@/lib/storage/scorp-storage";

const SAMPLE = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";

test("chemin commis bordereau reconnu pour alias", () => {
  const key = `local:commis/bordereau/${SAMPLE}/sheet.jpg`;
  const rel = scorpMediaRelativeFromStorageKey(key);
  assert.match(rel, /^commis\/bordereau\/.+\/sheet\.jpg$/i);
});

test("chemin contrat refuse pour alias commis", () => {
  const rel = scorpMediaRelativeFromStorageKey("local:contracts/abc123/sheet.jpg");
  assert.doesNotMatch(rel, /^commis\/bordereau\/.+\/sheet\.jpg$/i);
});

test("chemin contrat fiche empilé distinct du bordereau commis", () => {
  const rel = scorpMediaRelativeFromStorageKey("local:contracts/cmcdi01/fiche/sheet-stacked.jpg");
  assert.match(rel, /^contracts\/.+\/fiche\/sheet-stacked\.jpg$/i);
  assert.doesNotMatch(rel, /^commis\/bordereau\/.+\/sheet\.jpg$/i);
});
