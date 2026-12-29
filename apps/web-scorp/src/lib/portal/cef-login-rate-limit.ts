const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 12;

type Bucket = { count: number; resetAt: number };

const byIp = new Map<string, Bucket>();
const byLogin = new Map<string, Bucket>();

function take(map: Map<string, Bucket>, key: string): boolean {
  const now = Date.now();
  const prev = map.get(key);
  if (!prev || now >= prev.resetAt) {
    map.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (prev.count >= MAX_ATTEMPTS) return false;
  prev.count += 1;
  return true;
}

export function checkCefLoginRateLimit(ip: string, loginUsername: string): boolean {
  const loginKey = loginUsername.trim().toLowerCase();
  if (!take(byIp, ip || "unknown")) return false;
  if (loginKey && !take(byLogin, loginKey)) return false;
  return true;
}