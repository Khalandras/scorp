import { auth } from "@/auth";
import { PortalShellClient } from "@/components/portal/PortalShellClient";
import { redirect } from "next/navigation";
import { hasEmployerPortalAccess } from "@/lib/portal-employer-access";
import { buildCommandPaletteTools, buildPortalNav } from "@/lib/portal-nav";
import {
  PROFILE_HREF,
  resolveAvatarUrl,
  resolveDisplayName,
} from "@/lib/scorp-user-presentation";
import { hasMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";

export async function PortalShell({ children }: { children: React.ReactNode }) {
  const session = await auth();
  let account = null;
  let ledgerHudGateEnabled = false;
  let ledgerAccess = false;
  let clientFacingHud = false;
  let commandPaletteTools = buildCommandPaletteTools({
    siteRole: SiteRole.VISITOR,
    ledgerAccess: false,
    khandralasModerator: false,
  });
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
    if (!user) {
      redirect("/login?error=session_invalid");
    }
    account = {
      displayName: resolveDisplayName(user, session),
      imageUrl: resolveAvatarUrl(user, session),
      profileHref: PROFILE_HREF,
    };
    const employerPortalAccess = await hasEmployerPortalAccess(user);
    const navOpts = { employerPortalAccess };
    navItems = buildPortalNav(user, navOpts);
    commandPaletteTools = buildCommandPaletteTools(user, navOpts);
    ledgerAccess = Boolean(user.ledgerAccess);
    ledgerHudGateEnabled = ledgerAccess && hasMinRole(user.siteRole, SiteRole.ASSISTANT);
    clientFacingHud = !hasMinRole(user.siteRole, SiteRole.ASSISTANT);
  }

  return (
    <PortalShellClient
      navItems={navItems}
      account={account}
      ledgerHudGateEnabled={ledgerHudGateEnabled}
      ledgerAccess={ledgerAccess}
      clientFacingHud={clientFacingHud}
      commandPaletteTools={commandPaletteTools}
    >
      {children}
    </PortalShellClient>
  );
}