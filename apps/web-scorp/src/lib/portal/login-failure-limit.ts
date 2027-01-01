import { normalizeLoginUsername } from "@/lib/portal/login-username";

/** Limite les échecs de connexion (mémoire du processus, remise à zéro au redémarrage). */
const WINDOW_MS = 15 * 60 * 1000;
/** Par couple adresse + identifiant : un tiers ne peut pas bloquer le compte d'un autre. */
const MAX_PER_LOGIN = 10;
/** Par adresse, tous identifiants confondus. */
const MAX_PER_IP = 40;
const MAX_TRACKED_KEYS = 10_000;

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

function keys(ip: string, loginUsername: string) {
  return { ipKey: `ip:${ip}`, loginKey: `login:${ip}:${normalizeLoginUsername(loginUsername)}` };
}

function failures(key: string, now: number): number {
  const bucket = buckets.get(key);
  return bucket && now < bucket.resetAt ? bucket.count : 0;
}

function add(key: string, now: number) {
  const bucket = buckets.get(key);
  if (bucket && now < bucket.resetAt) {
    bucket.count += 1;
    return;
  }
  buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
}

function prune(now: number) {
  if (buckets.size < MAX_TRACKED_KEYS) return;
  for (const [key, bucket] of buckets) {
    if (now >= bucket.resetAt) buckets.delete(key);
  }
}

/** Cloudflare d'abord ; sinon dernier maillon ajouté par nginx (le premier est falsifiable). */
export function loginClientIp(headers: Headers): string {
  return (
    headers.get("cf-connecting-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
    headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

export function isLoginBlocked(ip: string, loginUsername: string, now = Date.now()): boolean {
  const { ipKey, loginKey } = keys(ip, loginUsername);
  return failures(loginKey, now) >= MAX_PER_LOGIN || failures(ipKey, now) >= MAX_PER_IP;
}

export function recordLoginFailure(ip: string, loginUsername: string, now = Date.now()) {
  prune(now);
  const { ipKey, loginKey } = keys(ip, loginUsername);
  add(ipKey, now);
  add(loginKey, now);
}

export function clearLoginFailures(ip: string, loginUsername: string) {
  buckets.delete(keys(ip, loginUsername).loginKey);
}
