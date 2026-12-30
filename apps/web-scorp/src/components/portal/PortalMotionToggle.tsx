"use client";

import { usePortalShellMotionPrefs } from "@/components/portal/PortalShellMotionContext";

export function PortalMotionToggle() {
  const { userMotionEnabled, setUserMotionEnabled, effectiveSkipMotion } =
    usePortalShellMotionPrefs();

  return (
    <button
      type="button"
      onClick={() => setUserMotionEnabled(!userMotionEnabled)}
      className="scorp-focus-ring hidden rounded border border-[var(--portal-border)] px-2 py-0.5 text-[10px] text-[var(--scorp-muted)] hover:text-[var(--scorp-text)] min-[768px]:inline-block"
      aria-pressed={!effectiveSkipMotion}
      title="Animations du portail"
    >
      Motion&nbsp;: {userMotionEnabled ? "Actif" : "Figé"}
    </button>
  );
}