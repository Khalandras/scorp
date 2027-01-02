import assert from "node:assert/strict";
import { test } from "node:test";
import { isPointInGraphViewport, resolveLabelOffset, type LabelRect } from "./cortex-label-collision";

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
test("cadrage : le centre de la vue et ses bords sont visibles, pas l'extérieur", () => {
  const view = { k: 2, x: 300, y: -100 };
  assert.equal(isPointInGraphViewport(300, -100, view, 1440, 775), true);
  assert.equal(isPointInGraphViewport(-50, -100, view, 1440, 775), true);
  assert.equal(isPointInGraphViewport(-100, -100, view, 1440, 775), false);
  assert.equal(isPointInGraphViewport(700, -100, view, 1440, 775), false);
});
test("un libellé de lien trouve une place près d'un cartouche grâce aux décalages élargis", () => {
  assert.equal(resolveLabelOffset(-60, -5, 120, 10, 0, box(), Infinity), null);
  assert.ok(resolveLabelOffset(-60, -5, 120, 10, 0, box(), Infinity, [1, 2, 3]));
});
