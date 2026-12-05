const WINDOW_MS = 10 * 60 * 1000;
const MAX = 60;

const buckets = new Map<string, { count: number; reset: number }>();

export function checkSearchRateLimit(userId: string): boolean {
  const now = Date.now();
  const cur = buckets.get(userId);
  if (!cur || now > cur.reset) {
    buckets.set(userId, { count: 1, reset: now + WINDOW_MS });
    return true;
  }
  if (cur.count >= MAX) return false;
  cur.count += 1;
  return true;
}
