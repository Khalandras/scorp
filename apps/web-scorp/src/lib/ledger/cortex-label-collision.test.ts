import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveLabelOffset, type LabelRect } from "./cortex-label-collision";

const box = (): LabelRect[] => [{ x: -50, y: -11, w: 100, h: 22, priority: 1000 }];

test("seuil infini : masqué s'il n'y a pas de place", () => {
  const placed = [{ x: -500, y: -500, w: 1000, h: 1000, priority: 1000 }];
  assert.equal(resolveLabelOffset(0, 0, 40, 10, 0, placed, Infinity), null);
  assert.equal(placed.length, 1);
});
test("un nom voisin s'écarte du cartouche grâce aux décalages élargis", () => {
  const spot = resolveLabelOffset(-40, -7, 80, 14, 900, box(), 80, [1, 2, 3]);
  assert.ok(spot && (spot.y >= 13 || spot.y + 14 <= -13));
});
