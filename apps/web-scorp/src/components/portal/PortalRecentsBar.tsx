"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { readPortalRecents, type PortalRecentEntry } from "@/lib/portal/portal-recents";
import { pathWithCefSess } from "@/lib/portal/cef-sess-client";

export function PortalRecentsBar() {
  const [items, setItems] = useState<PortalRecentEntry[]>([]);

  useEffect(() => {
    const sync = () => setItems(readPortalRecents().filter((e) => e.href !== "/portal").slice(0, 4));
    sync();
    window.addEventListener("portal-recents-change", sync);
    return () => window.removeEventListener("portal-recents-change", sync);
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="portal-recents-bar flex min-w-0 max-w-[40%] flex-1 items-center gap-1 overflow-x-auto max-[1180px]:max-w-[32%]">
      {items.map((item) => (
        <Link
          key={item.href}
          href={pathWithCefSess(item.href)}
          className="max-w-[9rem] shrink-0 truncate rounded border border-[color-mix(in_srgb,var(--portal-border)_80%,transparent)] px-2 py-0.5 text-[10px] uppercase tracking-wide text-[var(--scorp-muted)] hover:border-[var(--portal-cyber-accent-dim)] hover:text-[var(--portal-cyber-accent)]"
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}