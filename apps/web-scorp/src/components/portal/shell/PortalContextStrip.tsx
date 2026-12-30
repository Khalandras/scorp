"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { portalContextFromPathname } from "@/components/portal/shell/portal-context-from-path";
import { usePortalContextCount } from "@/components/portal/shell/PortalContextCountContext";

export function PortalContextStrip() {
  const pathname = usePathname() ?? "/portal";
  const params = useSearchParams();
  const { sector: pathSector, trail } = portalContextFromPathname(pathname);
  let sector = pathSector;
  if (pathname.startsWith("/admin/documents")) {
    sector = params.get("view") === "atelier" ? "Atelier mandats" : "Bibliothèque";
  }
  const count = usePortalContextCount();
  const segments = trail.length >= 2 ? trail.slice(1) : [sector];
  const crumb = segments.join(" > ");
  const label = count != null && count >= 0 ? `${crumb} (${count})` : crumb;

  return (
    <span
      className="min-w-0 shrink truncate font-portal-mono text-[10px] uppercase tracking-wide text-[color-mix(in_srgb,var(--portal-cyber-accent)_85%,var(--scorp-muted))]"
      title={label}
    >
      {crumb}
      {count != null && count >= 0 ? ` (${count})` : null}
    </span>
  );
}