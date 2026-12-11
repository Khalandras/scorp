import {
  LEDGER_GLYPH_STROKE,
  LEDGER_GLYPH_VIEWBOX,
  LEDGER_KIND_GLYPH_PATHS,
} from "@/lib/ledger/ledger-kind-glyphs";
import type { LedgerNodeKind } from "@/lib/ledger/ledger-graph";

export function drawLedgerKindGlyph(
  ctx: CanvasRenderingContext2D,
  kind: LedgerNodeKind,
  cx: number,
  cy: number,
  pixelSize: number,
  color: string,
  globalScale: number,
): void {
  const d = LEDGER_KIND_GLYPH_PATHS[kind];
  if (!d) return;
  const path = new Path2D(d);
  const s = pixelSize / LEDGER_GLYPH_VIEWBOX;
  ctx.save();
  ctx.translate(cx - pixelSize / 2, cy - pixelSize / 2);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.lineWidth = LEDGER_GLYPH_STROKE / (globalScale * s);
  ctx.lineJoin = "round";
  ctx.stroke(path);
  ctx.restore();
}