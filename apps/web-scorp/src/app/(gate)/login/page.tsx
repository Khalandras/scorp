import { Suspense } from "react";
import { auth } from "@/auth";
import { GateAccessTerminal } from "@/components/auth/GateAccessTerminal";
import { shouldAutoRedirectFromLogin } from "@/lib/login-auto-redirect";
import { redirect } from "next/navigation";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string; invite?: string; tab?: string }>;
}) {
  const sp = await searchParams;
  const callbackUrl = sp.callbackUrl?.startsWith("/") ? sp.callbackUrl : "/portal";
  const oauthError = sp.error;
  const session = await auth();
  if (await shouldAutoRedirectFromLogin(session, oauthError)) {
    redirect(callbackUrl);
  }

  const defaultTab = sp.tab === "register" ? "register" : undefined;

  return (
    <Suspense fallback={null}>
      {oauthError === "session_invalid" ? (
        <p className="mx-auto max-w-6xl px-4 pt-6 text-sm text-amber-100">
          Session invalide.{" "}
          <a href="/api/auth/reset-session" className="scorp-link">
            Réinitialisez la session
          </a>
          .
        </p>
      ) : null}
      <GateAccessTerminal initialInviteToken={sp.invite} defaultTab={defaultTab} />
    </Suspense>
  );
}