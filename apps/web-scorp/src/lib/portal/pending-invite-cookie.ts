import { cookies } from "next/headers";
import { hashPortalInviteToken } from "@/lib/portal-invite";

const COOKIE = "scorp_pending_invite";
const MAX_AGE_SEC = 3600;

export async function setPendingInviteCookie(token: string): Promise<void> {
  const jar = await cookies();
  const tokenHash = hashPortalInviteToken(token);
  jar.set(COOKIE, tokenHash, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SEC,
  });
}

export async function readPendingInviteHash(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(COOKIE)?.value ?? null;
}

export async function clearPendingInviteCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}