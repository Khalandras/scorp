"use client";

import { usePortalNavCollapse } from "@/components/portal/PortalNavCollapseContext";

export function PortalNavToggleButton() {
  const { collapsed, toggleCollapsed } = usePortalNavCollapse();

  return (
    <button
      type="button"
      onClick={toggleCollapsed}
      className="portal-nav-toggle hidden shrink-0 rounded border border-[color-mix(in_srgb,var(--portal-border)_90%,transparent)] p-1.5 text-[var(--scorp-muted)] hover:text-[var(--portal-cyber-accent)] md:inline-flex"
      aria-label={collapsed ? "Déplier le menu latéral" : "Replier le menu latéral"}
      aria-expanded={!collapsed}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M4 6h16M4 12h10M4 18h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </button>
  );
}