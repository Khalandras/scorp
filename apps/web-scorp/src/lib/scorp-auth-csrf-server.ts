import { headers } from "next/headers";

/** Jeton CSRF Auth.js (fetch serveur). La carte login navigateur utilise signIn() client. */
export async function getScorpAuthCsrfToken(): Promise<string | null> {
  const h = await headers();
  const host = h.get("x-forwarded-host")?.split(",")[0]?.trim() ?? h.get("host");
  const proto = h.get("x-forwarded-proto")?.split(",")[0]?.trim() ?? "https";
  if (!host) return null;

  const cookie = h.get("cookie");
  try {
    const res = await fetch(`${proto}://${host}/api/auth/csrf`, {
      headers: cookie ? { cookie } : {},
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { csrfToken?: string };
    return data.csrfToken?.trim() || null;
  } catch {
    return null;
  }
}