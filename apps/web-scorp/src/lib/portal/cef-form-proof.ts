import { decode, encode } from "next-auth/jwt";

const FORM_SALT = "scorp-cef-login-form";
const FORM_MAX_AGE = 15 * 60;

function authSecret(): string | null {
  const s = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  return s?.trim() || null;
}

/** Jeton signé dans le formulaire (CEF ne renvoie pas le cookie CSRF Auth.js). */
export async function createCefLoginFormProof(): Promise<string | null> {
  const secret = authSecret();
  if (!secret) return null;
  return encode({
    token: { kind: "cef-login-form" },
    secret,
    salt: FORM_SALT,
    maxAge: FORM_MAX_AGE,
  });
}

export async function verifyCefLoginFormProof(proof: string): Promise<boolean> {
  const secret = authSecret();
  if (!secret || !proof.trim()) return false;
  try {
    const token = await decode({ token: proof.trim(), secret, salt: FORM_SALT });
    return token?.kind === "cef-login-form";
  } catch {
    return false;
  }
}