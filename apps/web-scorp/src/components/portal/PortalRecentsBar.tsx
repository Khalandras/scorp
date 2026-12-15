"use client";

import { useEffect, useState } from "react";
import { PortalTransitionLink } from "@/components/navigation/PortalTransitionLink";
import { readPortalRecents, type PortalRecent } from "@/lib/portal/recents";

export function PortalRecentsBar() {
  const [items, setItems] = useState<PortalRecent[]>([]);

  useEffect(() => {
    const refresh = () => setItems(readPortalRecents());
    refresh();
    window.addEventListener("scorp-portal-recents", refresh);
    return () => window.removeEventListener("scorp-portal-recents", refresh);
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="flex min-w-0 snap-x snap-mandatory items-center gap-2 overflow-x-auto text-[10px] text-[var(--scorp-muted)] no-scrollbar">
      <span className="shrink-0 uppercase tracking-wider">Récents</span>
      {items.map((r) => (
        <PortalTransitionLink
          key={r.href}
          href={r.href}
          className="max-w-[8rem] shrink-0 snap-start truncate hover:text-[var(--scorp-gold)]"
          title={r.label}
        >
          {r.label}
        </PortalTransitionLink>
      ))}
    </div>
  );
}