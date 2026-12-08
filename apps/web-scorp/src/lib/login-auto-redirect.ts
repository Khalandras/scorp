import type { Session } from "next-auth";
import { scorpDb } from "@khalandras/db-scorp";
import { shouldSkipLoginAutoRedirect } from "@/lib/login-skip-auto-redirect";

export { shouldSkipLoginAutoRedirect };

export async function loginSessionUserExists(session: Session | null): Promise<boolean> {
  const id = session?.user?.id;
  if (!id) return false;
  const row = await scorpDb.user.findUnique({ where: { id }, select: { id: true, isBanned: true } });
  return Boolean(row && !row.isBanned);
}

export async function shouldAutoRedirectFromLogin(
  session: Session | null,
  oauthError: string | undefined,
): Promise<boolean> {
  if (!session?.user?.id) return false;
  if (shouldSkipLoginAutoRedirect(oauthError)) return false;
  return loginSessionUserExists(session);
}