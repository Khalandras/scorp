import { randomBytes } from "node:crypto";
import { scorpPublicBaseUrl } from "@/lib/scorp-public-url";

export const CLIENT_CONTRIBUTE_INVITE_TTL_DAYS = 30;

export function newClientContributeInviteToken(): string {
  return randomBytes(32).toString("base64url");
}

export function clientContributeInviteExpiry(from = new Date()): Date {
  const d = new Date(from);
  d.setDate(d.getDate() + CLIENT_CONTRIBUTE_INVITE_TTL_DAYS);
  return d;
}

export function isClientContributeInviteActive(
  act: {
    clientInviteExpiresAt: Date | null;
    clientContributeClosedAt: Date | null;
    status: string;
    clientInviteToken: string | null;
  },
  now = new Date(),
): boolean {
  if (act.status !== "DRAFT") return false;
  if (act.clientContributeClosedAt) return false;
  if (!act.clientInviteToken) return false;
  if (!act.clientInviteExpiresAt) return false;
  return act.clientInviteExpiresAt.getTime() > now.getTime();
}

export function publicLegalActContributeUrl(token: string, baseUrl?: string): string {
  return `${scorpPublicBaseUrl(baseUrl)}/a/contribute/${token}`;
}