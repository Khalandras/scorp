/** Erreurs query login : ne pas renvoyer l'utilisateur vers le portail (page + middleware Edge). */
export function shouldSkipLoginAutoRedirect(oauthError: string | undefined): boolean {
  if (!oauthError) return false;
  if (oauthError === "acces_refuse") return true;
  if (oauthError === "session_invalid") return true;
  if (
    oauthError === "Configuration" ||
    oauthError === "OAuthCallback" ||
    oauthError === "OAuthSignin" ||
    oauthError === "Callback"
  ) {
    return true;
  }
  return false;
}