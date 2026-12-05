type LsWireframeSilhouetteProps = {
  className?: string;
};

export function LsWireframeSilhouette({ className = "" }: LsWireframeSilhouetteProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 400 80"
      preserveAspectRatio="none"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M0 72 L40 48 L80 56 L120 32 L160 40 L200 24 L240 36 L280 20 L320 28 L360 16 L400 24 L400 80 L0 80 Z"
        fill="var(--scorp-signal-cold)"
      />
      <path
        d="M60 80 L100 52 L140 60 L180 44"
        stroke="var(--scorp-gold)"
        strokeWidth="0.5"
        opacity="0.35"
      />
    </svg>
  );
}
