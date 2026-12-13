import { randomBytes } from "node:crypto";
import { scorpPublicBaseUrl } from "@/lib/scorp-public-url";

export const ENGAGEMENT_PREVIEW_INVITE_TTL_DAYS = 30;

export function newEngagementPreviewInviteToken(): string {
  return randomBytes(32).toString("base64url");
}

export function engagementPreviewInviteExpiry(from = new Date()): Date {
  const d = new Date(from);
  d.setDate(d.getDate() + ENGAGEMENT_PREVIEW_INVITE_TTL_DAYS);
  return d;
}

export function isEngagementPreviewInviteActive(
  invite: { expiresAt: Date; revokedAt: Date | null },
  now = new Date(),
): boolean {
  if (invite.revokedAt) return false;
  return invite.expiresAt.getTime() > now.getTime();
}

export function publicEngagementMandatPreviewUrl(token: string, baseUrl?: string): string {
  return `${scorpPublicBaseUrl(baseUrl)}/a/mandat/${token}`;
}

export function engagementPreviewApiUrl(token: string, baseUrl?: string): string {
  return `${scorpPublicBaseUrl(baseUrl)}/api/public/engagement-preview/${token}`;
}