import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { CefTabletLoginPanel } from "@/components/auth/CefTabletLoginPanel";
import { getScorpServerSession } from "@/lib/portal/scorp-server-session";
import { scorpLoginNeedsCefZombieHeal } from "@/lib/portal/scorp-login-zombie-heal";
import { isCefLoginDesktopBranch, useCefLoginFlow } from "@/lib/scorp-cef-client";
import { CEF_HINT_PARAM, type CefLoginHint } from "@/lib/portal/cef-login-hint";

export default async function CefTabletLoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    callbackUrl?: string;
    logged_out?: string;
    clean?: string;
    legacy?: string;
    desktop?: string;
    [key: string]: string | undefined;
  }>;
}) {
  const sp = await searchParams;
  const h = await headers();
  const headerBag = new Headers();
  h.forEach((value, key) => headerBag.set(key, value));

  const cefFlow = useCefLoginFlow(headerBag, { tabletQuery: true });
  if (!cefFlow && sp.legacy !== "1") {
    const desk = new URL("/login", "https://scorp.khalandras.eu");
    if (sp.callbackUrl?.startsWith("/")) desk.searchParams.set("callbackUrl", sp.callbackUrl);
    redirect(desk.pathname + desk.search);
  }

  if (sp.clean !== "1" && (await scorpLoginNeedsCefZombieHeal(headerBag))) {
    const next = new URL("/login/cef", "https://scorp.khalandras.eu");
    next.searchParams.set("logged_out", "1");
    next.searchParams.set("clean", "1");
    if (sp.callbackUrl?.startsWith("/")) next.searchParams.set("callbackUrl", sp.callbackUrl);
    redirect(
      `/api/auth/reset-session?logged_out=1&next=${encodeURIComponent(`${next.pathname}${next.search}`)}`,
    );
  }

  const callbackUrl = sp.callbackUrl?.startsWith("/") ? sp.callbackUrl : "/portal";
  const portalSession = await getScorpServerSession();
  if (portalSession?.user?.id && sp.error !== "acces_refuse") {
    redirect(callbackUrl);
  }

  const hintRaw = sp[CEF_HINT_PARAM] ?? sp.cef_hint;
  const cefHint = (hintRaw?.trim() || null) as CefLoginHint | string | null;

  return (
    <div className="cef-tablet-login-wrap">
      <CefTabletLoginPanel
        callbackUrl={callbackUrl}
        error={sp.error}
        cefHint={cefHint}
        loggedOut={sp.logged_out === "1"}
        desktopBranch={isCefLoginDesktopBranch(sp)}
      />
    </div>
  );
}