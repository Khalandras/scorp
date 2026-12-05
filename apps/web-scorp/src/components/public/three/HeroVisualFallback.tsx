import {
  SCORP_SEAL_AXIS_H,
  SCORP_SEAL_AXIS_V,
  SCORP_SEAL_DIAMOND_PATH,
  SCORP_SEAL_RING,
  SCORP_SEAL_VIEWBOX,
} from "@/lib/scorp-seal-mark";

export function HeroVisualFallback({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`scorp-hero-seal h-full w-full ${className}`.trim()}
      viewBox={SCORP_SEAL_VIEWBOX}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <circle
        cx={SCORP_SEAL_RING.cx}
        cy={SCORP_SEAL_RING.cy}
        r={SCORP_SEAL_RING.r}
        stroke="currentColor"
        strokeWidth={SCORP_SEAL_RING.strokeWidth}
        className="scorp-hero-seal__ring text-[var(--scorp-gold)]"
      />
      <g className="scorp-hero-seal__diamond">
        <path
          d={SCORP_SEAL_DIAMOND_PATH}
          stroke="currentColor"
          strokeWidth="0.5"
          className="text-[var(--scorp-gold)]"
        />
      </g>
      <line
        x1={SCORP_SEAL_AXIS_V.x1}
        y1={SCORP_SEAL_AXIS_V.y1}
        x2={SCORP_SEAL_AXIS_V.x2}
        y2={SCORP_SEAL_AXIS_V.y2}
        stroke="currentColor"
        strokeWidth={SCORP_SEAL_AXIS_V.strokeWidth}
        className="text-[var(--scorp-muted)]"
      />
      <line
        x1={SCORP_SEAL_AXIS_H.x1}
        y1={SCORP_SEAL_AXIS_H.y1}
        x2={SCORP_SEAL_AXIS_H.x2}
        y2={SCORP_SEAL_AXIS_H.y2}
        stroke="currentColor"
        strokeWidth={SCORP_SEAL_AXIS_H.strokeWidth}
        className="scorp-hero-seal__axis-h text-[var(--scorp-gold)]"
      />
    </svg>
  );
}