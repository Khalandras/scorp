import {
  LEDGER_GLYPH_STROKE,
  LEDGER_GLYPH_VIEWBOX,
  LEDGER_KIND_GLYPH_PATHS,
} from "@/lib/ledger/ledger-kind-glyphs";
import type { LedgerNodeKind } from "@/lib/ledger/ledger-graph";

export function LedgerKindGlyph({
  kind,
  size = 12,
  className,
  style,
}: {
  kind: LedgerNodeKind;
  size?: 12 | 14;
  className?: string;
  style?: React.CSSProperties;
}) {
  const d = LEDGER_KIND_GLYPH_PATHS[kind];
  if (!d) return null;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${LEDGER_GLYPH_VIEWBOX} ${LEDGER_GLYPH_VIEWBOX}`}
      className={className}
      style={style}
      aria-hidden
    >
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth={LEDGER_GLYPH_STROKE}
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
      />
    </svg>
  );
}