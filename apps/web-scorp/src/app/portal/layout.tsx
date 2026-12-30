import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Session } from "next-auth";
import { PortalCyberEffects } from "@/components/portal/PortalCyberEffects";
import { PortalShell } from "@/components/portal/PortalShell";
import { CefPortalSsrRecovery } from "@/components/portal/CefPortalSsrRecovery";
import { PortalCefEntryLiteShell } from "@/components/portal/PortalCefEntryLiteShell";
import { PortalCefHydrationFallback } from "@/components/portal/PortalCefHydrationFallback";
import { getScorpServerSession } from "@/lib/portal/scorp-server-session";
import { preferScorpTabletUiFromHeaders } from "@/lib/portal/scorp-tablet-request";
import { SCORP_CEF_ENTRY_PREFIX } from "@/lib/portal/scorp-cef-sess-constants";
import { useCefLoginFlow } from "@/lib/scorp-cef-client";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const h = await headers();
  const headerBag = new Headers();
  h.forEach((value, key) => headerBag.set(key, value));
  const pathname = h.get("x-scorp-pathname")?.trim() ?? "";
  const cefEntryLite = pathname.startsWith(`${SCORP_CEF_ENTRY_PREFIX}/`);

  let session: Session | null = null;
  try {
    session = await getScorpServerSession();
  } catch {
    session = null;
  }

  if (!session?.user?.id) {
    const cefFlow = useCefLoginFlow(headerBag, { tabletQuery: false });
    const tabletUi = preferScorpTabletUiFromHeaders(headerBag);
    if (cefFlow || tabletUi) {
      return (
        <>
          <PortalCefHydrationFallback />
          <CefPortalSsrRecovery />
        </>
      );
    }
    redirect("/login?error=session");
  }

  if (cefEntryLite) {
    return (
      <>
        <PortalCefHydrationFallback />
        <PortalCefEntryLiteShell>{children}</PortalCefEntryLiteShell>
      </>
    );
  }

  const skipPortalMotion = preferScorpTabletUiFromHeaders(headerBag);

  return (
    <PortalCyberEffects>
      <PortalCefHydrationFallback />
      <PortalShell skipPortalMotion={skipPortalMotion}>{children}</PortalShell>
    </PortalCyberEffects>
  );
}