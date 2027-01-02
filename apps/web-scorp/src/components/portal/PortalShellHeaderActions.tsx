"use client";

import Link from "next/link";
import { PortalNotificationBell } from "@/components/portal/PortalNotificationBell";
import { ScorpHeaderAccount } from "@/components/public/ScorpHeaderAccount";

export function PortalShellHeaderActions({
  account,
}: {
  account: {
    displayName: string;
    imageUrl: string | null;
    profileHref: string;
  } | null;
}) {
  return (
    <nav className="flex min-w-0 items-center gap-3 text-sm">
      <Link href="/" className="text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)] max-sm:hidden">
        Vitrine
      </Link>
      <PortalNotificationBell />
      {account ? <ScorpHeaderAccount {...account} /> : null}
    </nav>
  );
}