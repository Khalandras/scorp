"use client";

import { useEffect, type RefObject } from "react";

export function useScrollActiveTabIntoView(
  navRef: RefObject<HTMLElement | null>,
  activeKey: string,
) {
  useEffect(() => {
    const root = navRef.current;
    if (!root) return;
    const active = root.querySelector('[data-tab-active="true"]');
    if (active instanceof HTMLElement) {
      active.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    }
  }, [activeKey, navRef]);
}

export const portalScrollTabsNavClassName =
  "font-portal-mono flex flex-nowrap gap-2 overflow-x-auto border-b border-[var(--portal-border)] pb-3 text-xs snap-x snap-mandatory no-scrollbar";

export function portalScrollTabLinkClassName(active: boolean): string {
  return `inline-flex shrink-0 snap-start items-center gap-1.5 rounded border px-3 py-1.5 min-h-[38px] ${
    active
      ? "border-[var(--scorp-gold)] bg-[color-mix(in_srgb,var(--scorp-gold)_10%,transparent)] text-[var(--scorp-gold)]"
      : "border-transparent text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
  }`;
}