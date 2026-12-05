import { PortalInviteStatus, type Prisma, scorpDb } from "@khalandras/db-scorp";
import { hashPortalInviteToken, isPortalInviteTokenFormat } from "@/lib/portal-invite";

const invitePreviewInclude = {
  employerOrg: { select: { id: true, displayName: true, legalName: true, ownerUserId: true, status: true } },
  clientRecord: { select: { id: true, displayName: true } },
  matter: { select: { id: true, title: true, number: true, clientRecordId: true } },
} satisfies Prisma.PortalInviteInclude;

export type PortalInvitePreview = Prisma.PortalInviteGetPayload<{ include: typeof invitePreviewInclude }>;

export type ResolvedPortalInvite =
  | { ok: false; reason: "invalid_token" | "not_found" | "revoked" | "consumed" | "expired" | "reserved" }
  | { ok: true; invite: PortalInvitePreview };

export async function resolvePortalInviteByToken(token: string): Promise<ResolvedPortalInvite> {
  if (!isPortalInviteTokenFormat(token)) {
    return { ok: false, reason: "invalid_token" };
  }
  const tokenHash = hashPortalInviteToken(token);
  const invite = await scorpDb.portalInvite.findUnique({
    where: { tokenHash },
    include: invitePreviewInclude,
  });
  if (!invite) return { ok: false, reason: "not_found" };

  const now = new Date();
  if (invite.status === PortalInviteStatus.REVOKED) return { ok: false, reason: "revoked" };
  if (invite.status === PortalInviteStatus.CONSUMED) return { ok: false, reason: "consumed" };
  if (invite.status === PortalInviteStatus.EXPIRED || invite.expiresAt.getTime() <= now.getTime()) {
    if (invite.status === PortalInviteStatus.ACTIVE) {
      await scorpDb.portalInvite.update({
        where: { id: invite.id },
        data: { status: PortalInviteStatus.EXPIRED },
      });
    }
    return { ok: false, reason: "expired" };
  }
  if (invite.status === PortalInviteStatus.RESERVED) {
    return { ok: false, reason: "reserved" };
  }
  if (invite.status !== PortalInviteStatus.ACTIVE) {
    return { ok: false, reason: "not_found" };
  }

  return { ok: true, invite };
}