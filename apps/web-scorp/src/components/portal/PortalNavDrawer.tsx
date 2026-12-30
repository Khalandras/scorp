"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { PortalNavSection } from "@/lib/portal-nav";
import { PortalSideNav } from "@/components/portal/PortalSideNav";

export function PortalNavDrawer({ sections }: { sections: PortalNavSection[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div>
      <button
        type="button"
        className="scorp-focus-ring min-h-[44px] rounded border border-[var(--portal-border)] px-3 py-2 text-sm text-[var(--scorp-muted)]"
        aria-expanded={open}
        aria-controls="portal-mobile-drawer"
        onClick={() => setOpen(!open)}
      >
        Outils
      </button>
      {open ? (
        <div
          id="portal-mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation portail"
          className="scorp-drawer-backdrop fixed inset-0 z-[60] flex flex-col"
        >
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            aria-label="Fermer"
            onClick={() => setOpen(false)}
          />
          <div className="scorp-drawer-panel relative mt-auto max-h-[85vh] border-t border-[var(--portal-border)] bg-[var(--portal-surface)] px-6 pb-10 pt-8">
            <p className="portal-signal-label text-[var(--portal-cyber-accent)]">Portail</p>
            <div className="mt-6" onClick={() => setOpen(false)} role="presentation">
              <PortalSideNav sections={sections} />
            </div>
            <Link
              href="/"
              className="scorp-focus-ring mt-8 inline-block text-sm text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
              onClick={() => setOpen(false)}
            >
              Retour vitrine
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}