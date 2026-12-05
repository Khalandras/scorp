"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { facadePortalB2b } from "@/content/facade";

const links = [
  { href: "/admin", label: "Tableau", exact: true },
  { href: "/admin/requests", label: "Demandes" },
  { href: "/admin/patron-requests", label: "Dirigeants" },
  { href: "/admin/b2b-agreements", label: facadePortalB2b.adminNavLabel },
  { href: "/admin/users", label: "Comptes" },
  { href: "/admin/journal", label: "Journal" },
  { href: "/admin/documents", label: "Documents" },
  { href: "/admin/hosted", label: "Fichiers hébergés" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="mb-8 flex flex-wrap gap-2 border-b border-[var(--portal-border)] pb-4" aria-label="Administration">
      {links.map((l) => {
        const active = l.exact ? pathname === l.href : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`scorp-focus-ring rounded px-3 py-1.5 text-xs uppercase tracking-wider ${
              active
                ? "bg-[color-mix(in_srgb,var(--scorp-gold)_12%,transparent)] text-[var(--scorp-gold)]"
                : "text-[var(--scorp-muted)] hover:text-[var(--scorp-text)]"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
