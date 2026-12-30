import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getScorpServerSession } from "@/lib/portal/scorp-server-session";
import { preferScorpTabletUiFromHeaders } from "@/lib/portal/scorp-tablet-request";
import { scorpCefLoginPageUrl } from "@/lib/portal/cef-login-redirect-url";
import { useCefLoginFlow } from "@/lib/scorp-cef-client";
import { CefPortalSessionBridge } from "@/components/portal/CefPortalSessionBridge";
import { PortalHeaderBrand } from "@/components/portal/PortalHeaderBrand";
import { PortalShellHeaderActions } from "@/components/portal/PortalShellHeaderActions";
import { PortalHudBar } from "@/components/portal/PortalHudBar";
import { PortalShellChrome } from "@/components/portal/PortalShellChrome";
import { PortalNavCollapseProvider } from "@/components/portal/PortalNavCollapseContext";
import { PortalShellMotionProvider } from "@/components/portal/PortalShellMotionContext";
import { PortalShellTabletRoot } from "@/components/portal/PortalShellTabletRoot";
import { PortalRouteRecentsTracker } from "@/components/portal/PortalRouteRecentsTracker";
import { hasEmployerPortalAccess } from "@/lib/portal-employer-access";
import { buildPortalNav, buildPortalNavSections } from "@/lib/portal-nav";
import { PortalContextCountProvider } from "@/components/portal/shell/PortalContextCountContext";
import { PortalSyncProvider } from "@/components/portal/shell/PortalSyncProvider";
import {
  PROFILE_HREF,
  resolveAvatarUrl,
  resolveDisplayName,
} from "@/lib/scorp-user-presentation";
import { hasMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";

export async function PortalShell({
  children,
  skipPortalMotion = false,
}: {
  children: React.ReactNode;
  skipPortalMotion?: boolean;
}) {
  const session = await getScorpServerSession();
  if (!session?.user?.id) {
    const h = await headers();
    const headerBag = new Headers();
    h.forEach((value, key) => headerBag.set(key, value));
    const cefFlow = useCefLoginFlow(headerBag, { tabletQuery: false });
    const tabletUi = preferScorpTabletUiFromHeaders(headerBag);
    if (cefFlow || tabletUi) {
      const back = scorpCefLoginPageUrl("session");
      redirect(`${back.pathname}${back.search}`);
    }
    redirect("/login?error=session");
  }
  let account = null;
  let ledgerHudGateEnabled = false;
  let navSections = buildPortalNavSections({
    siteRole: SiteRole.VISITOR,
    ledgerAccess: false,
    khandralasModerator: false,
  });

  if (session.user?.id) {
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
      navSections = buildPortalNavSections(user, { employerPortalAccess });
      ledgerHudGateEnabled =
        Boolean(user.ledgerAccess) && hasMinRole(user.siteRole, SiteRole.ASSISTANT);
    }
  }

  return (
    <PortalNavCollapseProvider>
    <PortalShellMotionProvider skipPortalMotion={skipPortalMotion}>
    <PortalShellTabletRoot ssrTablet={skipPortalMotion}>
      <CefPortalSessionBridge />
      <PortalRouteRecentsTracker />
      <header className="portal-chrome-scanlines relative border-b border-[var(--portal-border)] scorp-header-gold-bar">
        <div className="portal-shell-container relative z-50 mx-auto flex w-full min-w-0 max-w-[1800px] items-center justify-between gap-fib-2 px-fib-3 py-fib-2">
          <PortalHeaderBrand />
          <PortalShellHeaderActions account={account} />
        </div>
        <PortalHudBar ledgerHudGateEnabled={ledgerHudGateEnabled} />
      </header>
      <main className="portal-shell-main flex min-w-0 flex-1 flex-col">
        <PortalContextCountProvider>
          <PortalSyncProvider>
            <PortalShellChrome navSections={navSections} skipPortalMotion={skipPortalMotion}>
              {children}
            </PortalShellChrome>
          </PortalSyncProvider>
        </PortalContextCountProvider>
      </main>
    </PortalShellTabletRoot>
    </PortalShellMotionProvider>
    </PortalNavCollapseProvider>
  );
}
