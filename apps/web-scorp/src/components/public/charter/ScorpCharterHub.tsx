"use client";

import type { RefObject } from "react";

type ScorpCharterHubProps = {
  hubRef: RefObject<HTMLButtonElement | null>;
  onHubClick: () => void;
};

export function ScorpCharterHub({ hubRef, onHubClick }: ScorpCharterHubProps) {
  return (
    <button
      type="button"
      ref={hubRef}
      className="scorp-charter-hub scorp-focus-ring"
      aria-label="Charte du cabinet"
      onClick={onHubClick}
    >
      <span className="scorp-charter-hub__ring" aria-hidden />
      <span className="scorp-charter-hub__core" aria-hidden>
        <svg className="scorp-charter-hub__diamond" width="36" height="36" viewBox="0 0 200 200" fill="none" aria-hidden>
          <path
            d="M100 28 L172 100 L100 172 L28 100 Z"
            stroke="var(--scorp-gold)"
            strokeWidth="1.2"
            opacity="0.85"
          />
        </svg>
      </span>
      <span className="scorp-charter-hub__label">Charte</span>
    </button>
  );
}
