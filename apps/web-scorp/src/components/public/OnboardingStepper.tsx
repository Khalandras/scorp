"use client";

import { useEffect, useState } from "react";

const steps = [
  { id: "identity", label: "Identité", field: "displayName" },
  { id: "role", label: "Rôle", field: "roleRequested" },
  { id: "motive", label: "Motif", field: "motive" },
] as const;

export function OnboardingStepper() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const cleanups: (() => void)[] = [];
    steps.forEach((s, i) => {
      const el = document.querySelector<HTMLElement>(`[name="${s.field}"]`);
      if (!el) return;
      const onFocus = () => setActive(i);
      el.addEventListener("focus", onFocus);
      cleanups.push(() => el.removeEventListener("focus", onFocus));
    });
    return () => cleanups.forEach((fn) => fn());
  }, []);

  return (
    <ol className="mb-8 flex gap-2 border-b border-[var(--scorp-border)] pb-6 text-xs uppercase tracking-wider">
      {steps.map((s, i) => (
        <li
          key={s.id}
          className={`flex-1 text-center transition-colors duration-[var(--motion-base)] ${i <= active ? "text-[var(--scorp-gold)]" : "text-[var(--scorp-muted)]"}`}
        >
          <span className="font-display text-lg">{String(i + 1).padStart(2, "0")}</span>
          <p className="mt-1">{s.label}</p>
        </li>
      ))}
    </ol>
  );
}
