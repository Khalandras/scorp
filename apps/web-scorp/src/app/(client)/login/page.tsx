import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ScorpCredentialsSignInForm } from "@/components/auth/ScorpCredentialsSignInForm";
import { ScorpDiscordSignInButton } from "@/components/auth/ScorpDiscordSignInButton";
import { LoginSeal } from "@/components/public/LoginSeal";
import { SecureAccessPanel } from "@/components/public/SecureAccessPanel";
import { PublicPageHeader } from "@/components/public/PublicPageHeader";
import { facadeGate, facadeHudSystem, facadeLabels } from "@/content/facade";
import { shouldAutoRedirectFromLogin } from "@/lib/login-auto-redirect";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  const sp = await searchParams;
  const callbackUrl = sp.callbackUrl?.startsWith("/") ? sp.callbackUrl : "/portal";
  const oauthError = sp.error;
  const session = await auth();
  if (await shouldAutoRedirectFromLogin(session, oauthError)) {
    redirect(callbackUrl);
  }
  const showOAuthRetry =
    oauthError === "Configuration" ||
    oauthError === "OAuthCallback" ||
    oauthError === "OAuthSignin" ||
    oauthError === "Callback";
  return (
    <>
      <PublicPageHeader
        kicker={facadeLabels.internalSpace}
        title={facadeGate.loginTitle}
        description={facadeGate.loginDescription}
        className="lg:hidden"
        hud
        breadcrumb="login"
        hudSector={facadeHudSystem.sectorGate}
      />
      <div className="mx-auto max-w-6xl px-4 py-10 md:py-16">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-start">
          <div className="hidden lg:block">
            <LoginIntro />
          </div>
          <div className="mx-auto w-full max-w-md lg:max-w-none">
            <SecureAccessPanel channelLabel={facadeGate.secureChannelLabel}>
              <LoginSeal className="mb-6 mt-2 lg:mb-8 [&_svg]:h-[140px] [&_svg]:w-[140px]" />
              <h2 className="font-display text-2xl text-white lg:hidden">Identifiez-vous</h2>
              <p className="mt-3 text-sm text-[var(--scorp-muted)] lg:mt-0">
                {facadeGate.loginClients} {facadeGate.loginStaff}
              </p>
              {oauthError === "session_invalid" && (
                <p className="mt-4 rounded border border-amber-900/60 bg-amber-950/30 px-4 py-3 text-sm text-amber-100">
                  Session invalide ou compte introuvable.{" "}
                  <a href="/api/auth/reset-session" className="scorp-link">
                    Réinitialisez la session
                  </a>
                  , puis reconnectez-vous (identifiant cabinet ou Discord).
                </p>
              )}
              <div className="mt-6 rounded border border-amber-900/40 bg-amber-950/20 px-4 py-3 text-sm text-amber-100/95">
                <p className="font-medium text-amber-100">{facadeGate.loginInvitationTitle}</p>
                <p className="mt-2 text-xs leading-relaxed text-[var(--scorp-muted)]">
                  {facadeGate.loginInvitationBody}
                </p>
              </div>
              <p className="mt-6 text-xs font-medium uppercase tracking-wide text-[var(--scorp-muted)]">
                {facadeGate.loginExistingAccountTitle}
              </p>
              {oauthError === "acces_refuse" && (
                <p className="mt-4 rounded border border-red-900/80 bg-red-950/40 px-4 py-3 text-sm text-red-300">
                  Accès refusé. Contactez le cabinet ou soumettez une demande d&apos;accès après connexion.
                </p>
              )}
              {showOAuthRetry && (
                <p className="mt-4 rounded border border-amber-900/60 bg-amber-950/30 px-4 py-3 text-sm text-amber-100">
                  {facadeGate.loginOAuthRetry}
                </p>
              )}
              <ScorpCredentialsSignInForm
                callbackUrl={callbackUrl}
                loginUsernameLabel={facadeGate.loginUsernameLabel}
                passwordLabel={facadeGate.loginPasswordLabel}
                submitLabel={facadeGate.loginCredentialsCta}
              />
              <p className="mt-8 text-xs font-medium uppercase tracking-wide text-[var(--scorp-muted)]">
                {facadeGate.loginDiscordSectionTitle}
              </p>
              <DiscordLoginSecondary callbackUrl={callbackUrl} />
              <p className="mt-6 rounded border border-[var(--scorp-border)] bg-[color-mix(in_srgb,var(--scorp-surface)_85%,black)] px-4 py-3 text-xs leading-relaxed text-[var(--scorp-muted)]">
                {facadeGate.discordHint}
              </p>
              <LoginTrust />
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                <Link href="/" className="scorp-link">
                  ← Retour à la vitrine
                </Link>
                <a href="/api/auth/reset-session" className="scorp-link text-[var(--scorp-muted)]">
                  Réinitialiser la session
                </a>
              </div>
            </SecureAccessPanel>
          </div>
        </div>
      </div>
    </>
  );
}

function DiscordLoginSecondary({ callbackUrl }: { callbackUrl: string }) {
  return (
    <div className="mt-3">
      <ScorpDiscordSignInButton
        label={facadeGate.loginDiscordCta}
        className="scorp-btn-secondary w-full"
        callbackUrl={callbackUrl}
      />
    </div>
  );
}

function LoginTrust() {
  return (
    <div className="mt-6 space-y-2 border-t border-[var(--scorp-border)] pt-6 text-xs leading-relaxed text-[var(--scorp-muted)]">
      <p>{facadeGate.trustOrigin}</p>
      <p>
        <a href={facadeGate.trustParentUrl} className="scorp-link" rel="noopener">
          {facadeGate.trustParent}
        </a>
        {" · "}
        <Link href="/mentions" className="scorp-link">
          Mentions légales
        </Link>
      </p>
    </div>
  );
}

function LoginIntro() {
  return (
    <div className="pt-4">
      <p className="text-xs font-medium uppercase tracking-[0.3em] text-[var(--scorp-gold)]">{facadeLabels.internalSpace}</p>
      <h1 className="font-display mt-6 text-5xl font-medium leading-[1.1] text-white">{facadeGate.loginAsideTitle}</h1>
      <p className="mt-6 max-w-md text-lg leading-relaxed text-[var(--scorp-muted)]">{facadeGate.loginAsideBody}</p>
      <ul className="mt-10 space-y-4 border-l border-[var(--scorp-border)] pl-6 text-sm text-[var(--scorp-muted)]">
        <li>
          <span className="font-medium text-[var(--scorp-text)]">Clients</span>
          <br />
          {facadeGate.loginClients}
        </li>
        <li>
          <span className="font-medium text-[var(--scorp-text)]">Collaborateurs</span>
          <br />
          {facadeGate.loginStaff}
        </li>
      </ul>
    </div>
  );
}
