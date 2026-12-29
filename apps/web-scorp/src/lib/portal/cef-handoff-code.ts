import { decode, encode } from "next-auth/jwt";

const HANDOFF_SALT = "scorp-cef-handoff";
const HANDOFF_MAX_AGE = 120;

function authSecret(): string | null {
  const s = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  return s?.trim() || null;
}

export async function createCefHandoffCode(userId: string): Promise<string | null> {
  const secret = authSecret();
  if (!secret) return null;
  return encode({
    token: { sub: userId, kind: "cef-handoff" },
    secret,
    salt: HANDOFF_SALT,
    maxAge: HANDOFF_MAX_AGE,
  });
}

export async function verifyCefHandoffCode(code: string): Promise<string | null> {
  const secret = authSecret();
  if (!secret || !code.trim()) return null;
  try {
    const token = await decode({ token: code.trim(), secret, salt: HANDOFF_SALT });
    if (!token?.sub || token.kind !== "cef-handoff") return null;
    return token.sub as string;
  } catch {
    return null;
  }
}