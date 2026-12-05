"use client";

import { PortalTransitionLink } from "@/components/navigation/PortalTransitionLink";
import { usePathname } from "next/navigation";

export function PublicNavLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <PortalTransitionLink
      href={href}
      className={`scorp-focus-ring rounded-sm px-1 py-2 transition-colors duration-[var(--motion-fast)] ${
        active ? "scorp-nav-active" : "hover:text-[var(--scorp-gold)]"
      }`}
    >
      {label}
    </PortalTransitionLink>
  );
}
