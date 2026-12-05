export type AuthCookieDomainEnv = {
  authCookieDomain?: string;
  nodeEnv?: string;
};

function sharedSecureCookie(suffix: string, domain: string) {
  return {
    name: `__Secure-authjs.${suffix}`,
    options: {
      httpOnly: true,
      sameSite: "lax" as const,
      path: "/",
      secure: true,
      domain,
    },
  };
}

export function authCookieDomainConfig(
  env: AuthCookieDomainEnv = {
    authCookieDomain: process.env.AUTH_COOKIE_DOMAIN,
    nodeEnv: process.env.NODE_ENV,
  },
) {
  const domain = env.authCookieDomain?.trim();
  if (!domain || env.nodeEnv !== "production") return undefined;

  return {
    sessionToken: sharedSecureCookie("session-token", domain),
    callbackUrl: sharedSecureCookie("callback-url", domain),
    csrfToken: sharedSecureCookie("csrf-token", domain),
    pkceCodeVerifier: sharedSecureCookie("pkce.code_verifier", domain),
    state: sharedSecureCookie("state", domain),
    nonce: sharedSecureCookie("nonce", domain),
    webauthnChallenge: sharedSecureCookie("challenge", domain),
  };
}
