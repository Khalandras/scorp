"use client";

import { useEffect, useState } from "react";

const KEY = "scorp-portal-field-mode";

export function usePortalFieldMode(): [boolean, () => void] {
  const [on, setOn] = useState(false);

  useEffect(() => {
    try {
      setOn(sessionStorage.getItem(KEY) === "1");
    } catch {
      /* ignore */
    }
  }, []);

  function toggle() {
    setOn((prev) => {
      const next = !prev;
      try {
        sessionStorage.setItem(KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      document.documentElement.classList.toggle("portal-field-mode", next);
      return next;
    });
  }

  useEffect(() => {
    document.documentElement.classList.toggle("portal-field-mode", on);
  }, [on]);

  return [on, toggle];
}

export function PortalFieldModeToggle() {
  const [on, toggle] = usePortalFieldMode();
  return (
    <button
      type="button"
      onClick={toggle}
      className="min-h-[34px] shrink-0 rounded px-2.5 text-xs text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
    >
      Mode {on ? "terrain" : "bureau"}
    </button>
  );
}