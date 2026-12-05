import { scorpDb } from "@khalandras/db-scorp";
import { verifyPassword } from "@/lib/portal/password";
import { normalizeLoginUsername } from "@/lib/portal/login-username";

export async function authenticateCredentials(
  loginUsernameRaw: string,
  password: string,
): Promise<{ id: string; displayName: string } | null> {
  const loginUsername = normalizeLoginUsername(loginUsernameRaw);
  const user = await scorpDb.user.findUnique({
    where: { loginUsername },
    include: { profile: true },
  });
  if (!user || user.isBanned || !user.passwordHash) return null;
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) return null;
  return {
    id: user.id,
    displayName: user.profile?.displayName ?? loginUsername,
  };
}