"use client";

import { useEffect, useState } from "react";

function formatClock(d: Date): string {
  return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function PortalHudClock() {
  const [clock, setClock] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => setClock(formatClock(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!clock) return null;

  return (
    <span className="shrink-0 tabular-nums text-[10px] text-[var(--portal-cyber-accent-dim)]">
      {clock}
    </span>
  );
}