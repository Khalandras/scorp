const INTERNAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);
const INTERNAL_PORTS = new Set(["3007", "3017"]);

export function isInternalLegalActMediaOrigin(origin: string): boolean {
  try {
    const u = new URL(origin);
    if (INTERNAL_HOSTS.has(u.hostname)) return true;
    if (INTERNAL_PORTS.has(u.port)) return true;
    return false;
  } catch {
    return true;
  }
}

/** Corrige les URLs planches générées avec l’origin blue/green (localhost:3017). */
export function normalizeLegalActPageUrl(url: string, browserOrigin?: string): string {
  const fallback = (browserOrigin ?? (typeof window !== "undefined" ? window.location.origin : "")).replace(
    /\/$/,
    "",
  );
  try {
    const u = new URL(url);
    if (!isInternalLegalActMediaOrigin(u.origin) || !fallback) return url;
    const path = `${u.pathname}${u.search}`;
    return `${fallback}${path}`;
  } catch {
    return url;
  }
}

export function isLegalActJpegUrlSameOrigin(url: string, browserOrigin?: string): boolean {
  const origin = browserOrigin ?? (typeof window !== "undefined" ? window.location.origin : "");
  if (!origin) return false;
  try {
    const u = new URL(url);
    if (isInternalLegalActMediaOrigin(u.origin)) return false;
    return u.origin === origin.replace(/\/$/, "");
  } catch {
    return false;
  }
}