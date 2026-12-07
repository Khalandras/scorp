import test from "node:test";
import assert from "node:assert/strict";
import {
  publicCommisBordereauSheetPath,
  publicCommisBordereauUrl,
} from "@/lib/commis/commis-bordereau-storage";

const SAMPLE = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";

test("publicCommisBordereauSheetPath pointe vers api public", () => {
  assert.equal(
    publicCommisBordereauSheetPath(SAMPLE),
    `/api/public/commis-bordereau/${encodeURIComponent(SAMPLE)}/sheet.jpg`,
  );
});

test("publicCommisBordereauUrl combine host et chemin public", () => {
  assert.equal(
    publicCommisBordereauUrl(SAMPLE, "https://scorp.khalandras.eu"),
    `https://scorp.khalandras.eu/api/public/commis-bordereau/${encodeURIComponent(SAMPLE)}/sheet.jpg`,
  );
});