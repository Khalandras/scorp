import { isScorpCefUserAgent } from "@/lib/scorp-cef-client";

export type ScorpCefCookieProfile = "lax" | "partitioned";

/** Profil cookie session tablette. Env force ; sinon UA CitizenFX → partitioned. */
export function scorpCefCookieProfile(request?: Request | null): ScorpCefCookieProfile {
  const raw = process.env.SCORP_CEF_COOKIE_PROFILE?.trim().toLowerCase();
  if (raw === "partitioned") return "partitioned";
  if (raw === "lax") return "lax";
  if (request && isScorpCefUserAgent(request.headers.get("user-agent"))) {
    return "partitioned";
  }
  return "lax";
}

export function scorpCefCookieProfileLabel(request?: Request | null): string {
  const raw = process.env.SCORP_CEF_COOKIE_PROFILE?.trim().toLowerCase();
  if (raw === "partitioned" || raw === "lax") return raw;
  if (request && isScorpCefUserAgent(request.headers.get("user-agent"))) {
    return "partitioned (UA CEF)";
  }
  return "lax";
}