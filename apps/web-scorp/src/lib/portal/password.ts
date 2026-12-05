import bcrypt from "bcryptjs";

const ROUNDS = 12;
const MIN_LENGTH = 12;

export function validatePasswordStrength(password: string): string | null {
  const p = password.trim();
  if (p.length < MIN_LENGTH) {
    return `Le mot de passe doit comporter au moins ${MIN_LENGTH} caractères.`;
  }
  return null;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, ROUNDS);
}

export async function verifyPassword(password: string, passwordHash: string | null | undefined): Promise<boolean> {
  if (!passwordHash?.length) return false;
  return bcrypt.compare(password, passwordHash);
}