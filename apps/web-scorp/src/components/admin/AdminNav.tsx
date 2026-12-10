"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { facadePortalB2b } from "@/content/facade";
import type { AdminNavCounts } from "@/lib/admin/load-admin-nav-counts";

const links: {
  href: string;
  label: string;
  exact?: boolean;
  badgeKey?: keyof Pick<
    AdminNavCounts,
    "pendingAccessRequests" | "pendingPatronRequests" | "pendingB2bItems"
  >;
}[] = [
  { href: "/admin", label: "Tableau", exact: true },
  { href: "/admin/requests", label: "Demandes", badgeKey: "pendingAccessRequests" },
  { href: "/admin/patron-requests", label: "Dirigeants", badgeKey: "pendingPatronRequests" },
  { href: "/admin/b2b-agreements", label: facadePortalB2b.adminNavLabel, badgeKey: "pendingB2bItems" },
  { href: "/admin/users", label: "Comptes" },
  { href: "/admin/journal", label: "Journal" },
  { href: "/admin/documents", label: "Mandats cabinet" },
  { href: "/admin/hosted", label: "Fichiers hébergés" },
];

export function AdminNav({ counts }: { counts: AdminNavCounts }) {
  const pathname = usePathname();
  return (
    <nav className="mb-8 flex flex-wrap gap-2 border-b border-[var(--portal-border)] pb-4" aria-label="Administration">
      {links.map((l) => {
        const active = l.exact ? pathname === l.href : pathname.startsWith(l.href);
        const badge = l.badgeKey ? counts[l.badgeKey] : 0;
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`scorp-focus-ring relative inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs uppercase tracking-wider ${
              active
                ? "bg-[color-mix(in_srgb,var(--scorp-gold)_12%,transparent)] text-[var(--scorp-gold)]"
                : "text-[var(--scorp-muted)] hover:text-[var(--scorp-text)]"
            }`}
          >
            {l.label}
            {badge > 0 ? (
              <span
                className={`font-portal-mono min-w-[1.1rem] rounded px-1 py-0.5 text-[9px] tabular-nums ${
                  badge > 5
                    ? "border border-red-500/50 bg-red-950/40 text-red-200"
                    : "border border-amber-500/50 bg-amber-950/40 text-amber-200"
                }`}
              >
                {badge > 99 ? "99+" : badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}