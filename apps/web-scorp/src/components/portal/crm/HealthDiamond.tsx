import type { OrgHealthStatus } from "@/lib/portal/crm-health";

const STYLES: Record<OrgHealthStatus, { color: string; label: string }> = {
  green: { color: "var(--scorp-gold)", label: "Suivi à jour" },
  orange: { color: "#ff8a1f", label: "À relancer" },
  red: { color: "#ff3b3b", label: "Alerte" },
};

/** Losange lumineux d'état du suivi d'une structure (doré, ambre, rouge). */
export function HealthDiamond({ status, hint }: { status: OrgHealthStatus; hint?: string }) {
  const { color, label } = STYLES[status];
  const text = hint ? `${label} : ${hint}` : label;
  return (
    <span role="img" aria-label={text} title={text} className="inline-flex size-4 shrink-0 items-center justify-center">
      <span
        aria-hidden
        className="block size-2 rotate-45"
        style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
      />
    </span>
  );
}
