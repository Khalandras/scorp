import { scorpAuthCookieTag } from "@/lib/scorp-auth-cookies";

export function scorpCsrfCookieName(): string {
  const tag = scorpAuthCookieTag();
  return `${tag}.csrf-token`;
}

/** Vérifie le jeton CSRF formulaire contre le cookie Auth.js (format hash|token). */
export function verifyScorpAuthCsrf(cookieValue: string | undefined, csrfToken: string): boolean {
  if (!cookieValue?.trim() || !csrfToken.trim()) return false;
  let raw = cookieValue;
  try {
    raw = decodeURIComponent(raw);
  } catch {
    return false;
  }
  const parts = raw.split("|");
  if (parts.length !== 2) return false;
  return parts[1] === csrfToken.trim();
}
