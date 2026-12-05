"use client";

import Link from "next/link";
import { ScorpHeaderAccount, type ScorpHeaderAccountProps } from "@/components/public/ScorpHeaderAccount";
import { facadeLabels } from "@/content/facade";
import { useEffect, useState } from "react";

const links = [
  { href: "/expertises", label: "Expertises" },
  { href: "/cabinet", label: "Le cabinet" },
  { href: "/honoraires", label: "Honoraires" },
  { href: "/contact", label: "Contact" },
];

export function PublicNavMobile({
  clientHref,
  account,
}: {
  clientHref: string;
  account: ScorpHeaderAccountProps | null;
}) {
  const [open, setOpen] = useState(false);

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
    <div className="relative md:hidden">
      <button
        type="button"
        className="scorp-focus-ring rounded border border-[var(--scorp-border)] px-3 py-2 text-sm text-[var(--scorp-muted)]"
        aria-expanded={open}
        aria-controls="scorp-mobile-drawer"
        onClick={() => setOpen(!open)}
      >
        Menu
      </button>
      {open ? (
        <div
          id="scorp-mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation"
          className="scorp-drawer-backdrop fixed inset-0 z-[60] flex flex-col"
        >
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            aria-label="Fermer"
            onClick={() => setOpen(false)}
          />
          <div className="scorp-drawer-panel relative mt-auto max-h-[85vh] border-t border-[var(--scorp-border)] bg-[var(--scorp-bg-elevated)] px-6 pb-10 pt-8">
            <p className="text-xs font-medium uppercase tracking-[0.3em] text-[var(--scorp-gold)]">Navigation</p>
            <nav className="mt-8 flex flex-col gap-4">
              <Link href="/" className="font-display text-3xl text-white" onClick={() => setOpen(false)}>
                Accueil
              </Link>
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="font-display text-3xl text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]"
                  onClick={() => setOpen(false)}
                >
                  {l.label}
                </Link>
              ))}
              {account ? (
                <div className="mt-6" onClick={() => setOpen(false)} role="presentation">
                  <ScorpHeaderAccount {...account} />
                </div>
              ) : (
                <Link href={clientHref} className="scorp-btn-primary mt-4 w-fit" onClick={() => setOpen(false)}>
                  {facadeLabels.internalSpace}
                </Link>
              )}
            </nav>
          </div>
        </div>
      ) : null}
    </div>
  );
}
