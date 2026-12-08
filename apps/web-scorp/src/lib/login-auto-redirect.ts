import type { Session } from "next-auth";
import { scorpDb } from "@khalandras/db-scorp";

/** Erreurs query login : ne pas renvoyer l'utilisateur vers le portail tout de suite. */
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