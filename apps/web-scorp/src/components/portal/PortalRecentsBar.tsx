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
    <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto text-[10px] text-[var(--scorp-muted)]">
      <span className="shrink-0 uppercase tracking-wider">Récents</span>
      {items.map((r) => (
        <PortalTransitionLink key={r.href} href={r.href} className="shrink-0 hover:text-[var(--scorp-gold)]">
          {r.label}
        </PortalTransitionLink>
      ))}
    </div>
  );
}