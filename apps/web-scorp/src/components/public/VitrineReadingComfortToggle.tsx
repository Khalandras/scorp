"use client";

import { useEffect, useState } from "react";

const KEY = "scorp-vitrine-reading-comfort";

export function VitrineReadingComfortToggle() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    try {
      const v = localStorage.getItem(KEY);
      const enabled = v === "1";
      setOn(enabled);
      document.documentElement.style.setProperty(
        "--scorp-vitrine-line-height",
        enabled ? "1.75" : "1.55",
      );
      document.documentElement.style.setProperty(
        "--scorp-vitrine-paragraph-gap",
        enabled ? "1.25rem" : "0.75rem",
      );
    } catch {
      /* ignore */
    }
  }, []);

  function toggle() {
    const next = !on;
    setOn(next);
    try {
      localStorage.setItem(KEY, next ? "1" : "0");
    } catch {
      /* ignore */
    }
    document.documentElement.style.setProperty("--scorp-vitrine-line-height", next ? "1.75" : "1.55");
    document.documentElement.style.setProperty("--scorp-vitrine-paragraph-gap", next ? "1.25rem" : "0.75rem");
  }

  return (
    <button
      type="button"
      className="scorp-focus-ring rounded border border-[var(--scorp-border)] px-3 py-1 text-xs text-[var(--scorp-muted)]"
      onClick={toggle}
    >
      Lecture {on ? "confortable" : "standard"}
    </button>
  );
}