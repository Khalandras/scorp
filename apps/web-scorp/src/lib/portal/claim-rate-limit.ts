const buckets = new Map<string, { count: number; resetAt: number }>();

/** Limite en mémoire : 30 requêtes / 15 min par clé (process unique). */
export function claimRateLimit(
  key: string,
  limit = 30,
  windowMs = 15 * 60 * 1000,
): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  const row = buckets.get(key);
  if (!row || now >= row.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  if (row.count >= limit) {
    return { ok: false, retryAfterSec: Math.ceil((row.resetAt - now) / 1000) };
  }
  row.count += 1;
  return { ok: true };
}