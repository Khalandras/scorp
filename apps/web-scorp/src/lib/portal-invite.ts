import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { PortalInviteKind } from "@khalandras/db-scorp";

export const PORTAL_INVITE_TTL_DAYS = 14;

export function newPortalInviteToken(): string {
  return randomBytes(32).toString("base64url");
}

export function portalInviteExpiry(from = new Date()): Date {
  const d = new Date(from);
  d.setDate(d.getDate() + PORTAL_INVITE_TTL_DAYS);
  return d;
}

function invitePepper(): string {
  return process.env.PORTAL_INVITE_PEPPER ?? process.env.AUTH_SECRET ?? "dev-invite-pepper";
}

export function hashPortalInviteToken(token: string): string {
  return createHash("sha256").update(`${invitePepper()}:${token}`).digest("hex");
}

export function portalInvitePath(token: string): string {
  return `/invitation/${encodeURIComponent(token)}`;
}

export function portalInviteAbsoluteUrl(token: string, baseUrl: string): string {
  const base = baseUrl.replace(/\/$/, "");
  return `${base}${portalInvitePath(token)}`;
}

export function isPortalInviteTokenFormat(token: string): boolean {
  return token.length >= 16 && token.length <= 128;
}

export function safeCompareTokenHash(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}

export type CreatePortalInviteInput = {
  kind: PortalInviteKind;
  employerOrgId?: string;
  clientRecordId?: string;
  matterId?: string;
  createdByUserId: string;
};