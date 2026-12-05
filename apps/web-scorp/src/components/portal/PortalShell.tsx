import Link from "next/link";
import { auth } from "@/auth";
import { ScorpHeaderAccount } from "@/components/public/ScorpHeaderAccount";
import { PortalHudBar } from "@/components/portal/PortalHudBar";
import { PortalShellChrome } from "@/components/portal/PortalShellChrome";
import { hasEmployerPortalAccess } from "@/lib/portal-employer-access";
import { buildPortalNav } from "@/lib/portal-nav";
import {
  PROFILE_HREF,
  resolveAvatarUrl,
  resolveDisplayName,
} from "@/lib/scorp-user-presentation";
import { hasMinRole } from "@/lib/session";
import { brand } from "@/content/brand";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";

export async function PortalShell({ children }: { children: React.ReactNode }) {
  const session = await auth();
  let account = null;
  let ledgerHudGateEnabled = false;
  let navItems = buildPortalNav({
    siteRole: SiteRole.VISITOR,
    ledgerAccess: false,
    khandralasModerator: false,
  });

  if (session?.user?.id) {
    const user = await scorpDb.user.findUnique({
      where: { id: session.user.id },
      include: { profile: true },
    });
    if (user) {
      account = {
        displayName: resolveDisplayName(user, session),
        imageUrl: resolveAvatarUrl(user, session),
        profileHref: PROFILE_HREF,
      };
      const employerPortalAccess = await hasEmployerPortalAccess(user);
      navItems = buildPortalNav(user, { employerPortalAccess });
      ledgerHudGateEnabled =
        Boolean(user.ledgerAccess) && hasMinRole(user.siteRole, SiteRole.ASSISTANT);
    }
  }

  return (
    <div className="portal-shell portal-shell--cyber flex min-h-screen flex-col">
      <header className="portal-chrome-scanlines relative border-b border-[var(--portal-border)] scorp-header-gold-bar">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4">
          <Link href="/portal" className="font-display text-lg text-[var(--scorp-text)]">
            {brand.shortName}
            <span className="text-[var(--scorp-gold)]">.</span>
            <span className="ml-2 text-xs font-sans uppercase tracking-widest text-[var(--scorp-muted)]">
              Portail
            </span>
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/" className="text-[var(--scorp-muted)] hover:text-[var(--scorp-gold)]">
              Vitrine
            </Link>
            {account ? <ScorpHeaderAccount {...account} /> : null}
          </nav>
        </div>
        <PortalHudBar ledgerHudGateEnabled={ledgerHudGateEnabled} />
      </header>
      <main className="flex flex-1 flex-col">
        <PortalShellChrome navItems={navItems}>{children}</PortalShellChrome>
      </main>
    </div>
  );
}
