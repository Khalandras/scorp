import assert from "node:assert/strict";
import { test } from "node:test";
import { shortMatterTitle } from "./short-matter-title";

test("retire le client et la date", () => {
  assert.equal(shortMatterTitle("Fusillade gare routière · Jack MENDOZA · 30/12", "Jack Mendoza"), "Fusillade gare routière");
});
test("garde les autres précisions", () => {
  assert.equal(shortMatterTitle("Braquage ATM · Percy DUDLEY · Little Seoul · 23/12", "Percy DUDLEY"), "Braquage ATM · Little Seoul");
});
test("garde le titre entier s'il ne reste rien", () => {
  assert.equal(shortMatterTitle("Percy DUDLEY · 23/12", "Percy DUDLEY"), "Percy DUDLEY · 23/12");
  assert.equal(shortMatterTitle("Litige commercial", null), "Litige commercial");
});
