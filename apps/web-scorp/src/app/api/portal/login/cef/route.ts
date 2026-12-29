import { authenticateCredentials } from "@/lib/portal/authenticate-credentials";
import { createCefHandoffCode } from "@/lib/portal/cef-handoff-code";
import { cefLoginPostRedirect } from "@/lib/portal/cef-login-post-response";
import { scorpAuthBaseUrl } from "@/lib/scorp-auth-base-url";
import { scorpCsrfCookieName, verifyScorpAuthCsrf } from "@/lib/portal/scorp-auth-csrf-verify";
import { verifyCefLoginFormProof } from "@/lib/portal/cef-form-proof";
import { preferScorpCefLoginFlow } from "@/lib/scorp-cef-client";
import { checkCefLoginRateLimit } from "@/lib/portal/cef-login-rate-limit";
import { scorpCefLoginPageUrl } from "@/lib/portal/cef-login-redirect-url";
import {
  buildCefLandHopHtmlResponse,
  buildCefLandSessionResponse,
} from "@/lib/portal/cef-land-session-response";
import { cefLoginPostLandMode } from "@/lib/portal/cef-login-post-land-mode";

const CEF_LOGIN_GET_HTML = `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><title>Connexion tablette</title>
<style>body{font-family:system-ui,sans-serif;background:#0a0a0c;color:#e8e4dc;margin:0;padding:2rem;max-width:36rem}
a{color:#c9a962}</style></head>
<body>
<p>Cette URL ne s’ouvre pas dans le navigateur : la connexion tablette se fait via le formulaire sur <a href="/login/cef">/login/cef</a> (POST depuis FiveM).</p>
<p>Ne colle pas <code>/api/portal/login/cef</code> dans la barre d’adresse.</p>
</body></html>`;

export async function GET() {
  return new Response(CEF_LOGIN_GET_HTML, {
    status: 405,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      Allow: "POST",
    },
  });
}

function safeCallbackPath(raw: string | null): string {
  const path = raw?.trim();
  if (path?.startsWith("/") && !path.startsWith("//") && path !== "/") {
    return path;
  }
  return "/portal";
}

export async function POST(request: Request) {
  const form = await request.formData();
  const csrfToken = String(form.get("csrfToken") ?? "");
  const cookieHeader = request.headers.get("cookie") ?? "";
  const csrfCookie = cookieHeader
    .split(";")
    .map((p) => p.trim())
    .find((p) => p.startsWith(`${scorpCsrfCookieName()}=`))
    ?.slice(scorpCsrfCookieName().length + 1);

  const cefFormProof = String(form.get("cefFormProof") ?? "");
  const cefLoginIntent = String(form.get("cefLoginIntent") ?? "") === "1";
  const cefContext = preferScorpCefLoginFlow(request.headers, { cefLoginIntent });
  const csrfOk = verifyScorpAuthCsrf(csrfCookie, csrfToken);
  const proofOk = await verifyCefLoginFormProof(cefFormProof);

  const callbackUrl = safeCallbackPath(String(form.get("callbackUrl") ?? ""));

  if (!proofOk && !csrfOk) {
    const err = cefContext ? "cef_form" : "CredentialsSignin";
    const target = cefContext
      ? scorpCefLoginPageUrl(err, { callbackUrl, hint: "rej:form" })
      : new URL(`/login?error=${err}`, scorpAuthBaseUrl());
    return cefLoginPostRedirect(target, cefContext, 303, request);
  }

  const loginUsername = String(form.get("loginUsername") ?? "").trim();
  const password = String(form.get("password") ?? "");

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  if (!checkCefLoginRateLimit(ip, loginUsername)) {
    return cefLoginPostRedirect(
      scorpCefLoginPageUrl("rate_limit", { callbackUrl, hint: "rej:rate" }),
      cefContext,
      429,
      request,
    );
  }

  if (!loginUsername || !password) {
    return cefLoginPostRedirect(
      scorpCefLoginPageUrl("CredentialsSignin", { callbackUrl, hint: "rej:empty" }),
      cefContext,
      303,
      request,
    );
  }

  const user = await authenticateCredentials(loginUsername, password);
  if (!user) {
    return cefLoginPostRedirect(
      scorpCefLoginPageUrl("CredentialsSignin", {
        callbackUrl,
        hint: "rej:creds",
      }),
      cefContext,
      303,
      request,
    );
  }

  const code = await createCefHandoffCode(user.id);
  if (!code) {
    return cefLoginPostRedirect(
      scorpCefLoginPageUrl("Configuration", { callbackUrl }),
      cefContext,
      303,
      request,
    );
  }

  const postLand = cefContext ? cefLoginPostLandMode() : "303";
  const landed =
    postLand === "303"
      ? await buildCefLandSessionResponse(request, code, callbackUrl)
      : await buildCefLandHopHtmlResponse(request, code, callbackUrl);
  if (cefContext && landed.ok) {
    landed.response.headers.set("X-Scorp-Cef-Post-Land", postLand);
  }
  return landed.response;
}