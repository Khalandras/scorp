"use client";

import { useCallback, useState } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";

export function RedactedText({
  children,
  code,
}: {
  children: string;
  code?: string;
}) {
  const reduced = useReducedMotion();
  const [revealed, setRevealed] = useState(false);
  const [scanning, setScanning] = useState(false);

  const reveal = useCallback(() => {
    if (revealed || scanning) return;
    setScanning(true);
    window.setTimeout(() => {
      setRevealed(true);
      setScanning(false);
    }, 260);
  }, [revealed, scanning]);

  if (reduced) {
    return (
      <span className="scorp-redacted scorp-redacted--plain">
        {children}{" "}
        <span className="scorp-redacted__badge">[CLASSIFIÉ]</span>
      </span>
    );
  }

  const maskLabel = code ? `[REDACTED // ${code}]` : "[REDACTED // SUB-ROSA]";

  return (
    <span
      className={`scorp-redacted ${revealed ? "scorp-redacted--revealed" : ""} ${scanning ? "scorp-redacted--scanning" : ""}`}
      tabIndex={0}
      role="button"
      aria-label="Clause classifiée, survoler ou activer pour révéler"
      onMouseEnter={reveal}
      onFocus={reveal}
      onTouchStart={reveal}
    >
      {!revealed ? (
        <span className="scorp-redacted__mask" aria-hidden>
          <span className="scorp-redacted__mask-text">{maskLabel}</span>
          {scanning ? <span className="scorp-redacted__laser" /> : null}
        </span>
      ) : null}
      <span className="scorp-redacted__body">{children}</span>
    </span>
  );
}