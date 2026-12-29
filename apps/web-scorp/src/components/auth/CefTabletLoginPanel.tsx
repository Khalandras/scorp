import Link from "next/link";
import { createCefLoginFormProof } from "@/lib/portal/cef-form-proof";
import { getScorpAuthCsrfToken } from "@/lib/scorp-auth-csrf-server";
import { facadeGate, facadeLabels } from "@/content/facade";
import { brand } from "@/content/brand";
import type { CefLoginHint } from "@/lib/portal/cef-login-hint";
import { CefTabletLoginSubmitButton } from "@/components/auth/CefTabletLoginSubmitButton";
import { CefTabletProcedureNote } from "@/components/auth/CefTabletProcedureNote";

type Props = {
  callbackUrl: string;
  error?: string | null;
  cefHint?: CefLoginHint | string | null;
  loggedOut?: boolean;
  desktopBranch?: boolean;
};

function alertMessage(error: string | null | undefined, loggedOut: boolean): string | null {
  if (loggedOut) return facadeGate.loginLoggedOutBanner;
  if (error === "session" || error === "session_invalid") return facadeGate.loginErrorSession;
  if (error === "cef_form") return facadeGate.loginErrorCefForm;
  if (error === "rate_limit") return facadeGate.loginErrorRateLimit;
  if (error === "CredentialsSignin") return facadeGate.loginErrorCredentials;
  if (error === "Configuration") return facadeGate.loginErrorAuthConfig;
  return null;
}

/** Formulaire login tablette léger (CEF FiveM, sans vitrine lourde). */
export async function CefTabletLoginPanel({
  callbackUrl,
  error,
  cefHint,
  loggedOut = false,
  desktopBranch = false,
}: Props) {
  const cefFormProof = await createCefLoginFormProof();
  const csrfToken = await getScorpAuthCsrfToken();
  const banner = alertMessage(error, loggedOut);

  if (!cefFormProof) {
    return (
      <p className="cef-tablet-login__alert">
        Impossible de préparer la connexion sur ce terminal. Réessayez dans quelques instants.
      </p>
    );
  }

  return (
    <div className="cef-tablet-login">
      <p className="cef-tablet-login__kicker">{facadeLabels.internalSpace}</p>
      <h1 className="cef-tablet-login__title">{facadeGate.loginCardTitle}</h1>
      <p className="cef-tablet-login__lead">{facadeGate.loginCredentialsLead}</p>

      {banner ? <p className="cef-tablet-login__alert">{banner}</p> : null}
      {cefHint ? (
        <p className="cef-tablet-login__hint" role="status">
          Code diagnostic : {cefHint}
        </p>
      ) : null}

      <CefTabletProcedureNote />

      <form method="POST" action="/api/portal/login/cef" className="cef-tablet-login__form">
        <input type="hidden" name="cefLoginIntent" value={desktopBranch ? "0" : "1"} />
        <input type="hidden" name="cefFormProof" value={cefFormProof} />
        {csrfToken ? <input type="hidden" name="csrfToken" value={csrfToken} /> : null}
        <input type="hidden" name="callbackUrl" value={callbackUrl} />

        <label className="cef-tablet-login__label">
          <span>{facadeGate.loginUsernameLabel}</span>
          <input
            name="loginUsername"
            required
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder={facadeGate.loginUsernamePlaceholder}
            className="cef-tablet-login__input"
          />
        </label>

        <label className="cef-tablet-login__label">
          <span>Mot de passe</span>
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="cef-tablet-login__input"
          />
        </label>

        <CefTabletLoginSubmitButton label={facadeGate.loginCredentialsCta} />
      </form>

      <p className="cef-tablet-login__footer">
        {brand.shortName} · terminal sécurisé
      </p>
      <p className="cef-tablet-login__procedure-footer px-0">{facadeGate.loginTabletProcedureFooter}</p>
      <p className="cef-tablet-login__links">
        <Link href="/login/cef-probe">Sonde tablette</Link>
        {" · "}
        <Link href={`/api/auth/reset-session?logged_out=1&next=${encodeURIComponent("/login/cef?clean=1")}`}>
          Réinitialiser la session
        </Link>
        {" · "}
        <Link href="/login?tablet=1&legacy=1">Login vitrine</Link>
      </p>
    </div>
  );
}