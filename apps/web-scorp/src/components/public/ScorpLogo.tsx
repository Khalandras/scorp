"use client";

import type { ReactNode } from "react";
import { brand } from "@/content/brand";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/** S en escalier biseauté, coins Q, profil hero. */
const S_PATH_OUTER =
  "M 72 22 L 34 22 L 28 28 L 28 56 L 34 62 L 66 62 L 72 68 L 72 96 L 66 102 L 28 102 L 22 108";
const S_PATH_INNER =
  "M 76 18 L 30 18 L 22 26 L 22 58 L 30 66 L 62 66 L 70 74 L 70 106 L 62 114 L 18 114";

export type ScorpLogoVariant = "hero" | "header";

export function ScorpLogo({
  variant = "hero",
  animate = false,
  className = "",
  leadingSlot,
}: {
  variant?: ScorpLogoVariant;
  animate?: boolean;
  className?: string;
  /** Collé à gauche du monogramme S (hero vitrine). */
  leadingSlot?: ReactNode;
}) {
  const reduce = useReducedMotion();
  const motion = animate && !reduce;
  const size =
    variant === "header" ? "scorp-logo--compact" : variant === "hero" ? "scorp-logo--hero" : "";
  const mode = motion ? "scorp-logo--animate" : "scorp-logo--static";

  const withLeading = leadingSlot && variant === "hero";

  return (
    <div
      className={`scorp-logo ${size} ${mode} ${withLeading ? "scorp-logo--with-leading" : ""} ${className}`.trim()}
      role="img"
      aria-label={brand.lockupAriaLabel}
    >
      {withLeading ? leadingSlot : null}
      <svg className="scorp-s-monogram" viewBox="0 0 100 130" aria-hidden>
        <path className="scorp-s-path" d={S_PATH_OUTER} pathLength={540} />
        <path className="scorp-s-inner" d={S_PATH_INNER} pathLength={500} />
      </svg>
      <span className="scorp-midpoint" aria-hidden>
        ·
      </span>
      <div className="scorp-text-wrapper">
        <p className="scorp-corp-text">{brand.lockupWordmark}</p>
        {variant !== "header" ? (
          <span className="scorp-sub-text">{brand.lockupBaseline}</span>
        ) : null}
      </div>
    </div>
  );
}