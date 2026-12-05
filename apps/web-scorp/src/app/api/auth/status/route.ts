import { cookies } from "next/headers";
import { auth } from "@/auth";
import { scorpSessionCookieName } from "@/lib/scorp-auth-cookies";

/** Diagnostic session : détail réservé au dev, prod = ok uniquement. */
export async function GET() {
  const session = await auth();
  const ok = Boolean(session?.user?.id);
  if (process.env.NODE_ENV === "production") {
    return Response.json({ ok });
  }
  const jar = await cookies();
  const sessionCookie = jar.get(scorpSessionCookieName(true)) ?? jar.get(scorpSessionCookieName(false));
  const legacy = jar.get("__Secure-authjs.session-token") ?? jar.get("authjs.session-token");
  return Response.json({
    ok,
    userId: session?.user?.id ?? null,
    role: session?.siteRole ?? null,
    hasLegacySeocorpAuthCookie: Boolean(sessionCookie?.value),
    hasLegacyHubCookie: Boolean(legacy?.value),
  });
}
