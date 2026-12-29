/** Sortie POST /api/portal/login/cef en contexte tablette (FiveM CEF). */
export type CefLoginPostLandMode = "hop" | "303";

const ENV_KEY = "SCORP_CEF_LOGIN_POST_LAND";

/** Défaut hop (HTML 200). Mettre `303` pour tenter la navigation formulaire sans JS inline. */
export function cefLoginPostLandMode(): CefLoginPostLandMode {
  const raw = process.env[ENV_KEY]?.trim().toLowerCase();
  if (!raw || raw === "hop" || raw === "html" || raw === "hop-html") {
    return "hop";
  }
  if (raw === "303" || raw === "redirect" || raw === "see-other") {
    return "303";
  }
  return "hop";
}

export function cefLoginPostLandModeEnvKey(): string {
  return ENV_KEY;
}