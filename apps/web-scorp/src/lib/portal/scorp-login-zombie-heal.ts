import { cookies } from "next/headers";
import { auth } from "@/auth";
import { scorpSessionCookieNameCandidates } from "@/lib/scorp-auth-cookies";
import { scorpAuthSecureCookie } from "@/lib/portal/scorp-auth-secure-cookie";
import { getScorpServerSession } from "@/lib/portal/scorp-server-session";

/** Cookie session présent mais portail invalide (souvent sv périmé après logout). */
export async function scorpLoginNeedsCefZombieHeal(headers: Headers): Promise<boolean> {
  const portalSession = await getScorpServerSession();
  if (portalSession?.user?.id) return false;

  const cookieSession = await auth();
  const jar = await cookies();
  const pseudoReq = new Request("https://scorp.khalandras.eu/login", { headers });
  const secure = scorpAuthSecureCookie(pseudoReq);
  const sessionNames = scorpSessionCookieNameCandidates(secure);
  const hasSessionCookie = sessionNames.some((name) => jar.get(name)?.value);

  return Boolean(cookieSession?.user?.id || hasSessionCookie);
}