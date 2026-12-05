import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";

const COOKIE = "seo_ledger_gate";

export function signLedgerGate(): string {
  const secret = process.env.LEDGER_GATE_SECRET ?? process.env.AUTH_SECRET ?? "dev-ledger-gate";
  return createHmac("sha256", secret).update("ledger-gate-v1").digest("hex");
}

export async function hasLedgerGateCookie(): Promise<boolean> {
  const jar = await cookies();
  const value = jar.get(COOKIE)?.value;
  if (!value) return false;
  const expected = signLedgerGate();
  try {
    const a = Buffer.from(value);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function ledgerGateCookieOptions() {
  return {
    name: COOKIE,
    value: signLedgerGate(),
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  };
}

export function clearLedgerGateCookieOptions() {
  return {
    name: COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
}
