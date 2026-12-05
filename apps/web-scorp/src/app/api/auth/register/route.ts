import { NextResponse } from "next/server";
import { ProfileStatus, scorpDb } from "@khalandras/db-scorp";
import { hashPassword, validatePasswordStrength } from "@/lib/portal/password";
import { normalizeLoginUsername, validateLoginUsername } from "@/lib/portal/login-username";
import { hashPortalInviteToken } from "@/lib/portal-invite";
import { resolvePortalInviteByToken } from "@/lib/portal/resolve-portal-invite";
import { fulfillPortalInviteForUser } from "@/lib/portal/fulfill-portal-invite";
import { clearPendingInviteCookie, readPendingInviteHash } from "@/lib/portal/pending-invite-cookie";
import { z } from "zod";

const bodySchema = z.object({
  loginUsername: z.string().min(3).max(32),
  password: z.string().min(12).max(200),
  displayName: z.string().min(2).max(120),
  inviteToken: z.string().min(16).max(128).optional(),
});

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const usernameErr = validateLoginUsername(parsed.data.loginUsername);
  if (usernameErr) {
    return NextResponse.json({ error: "invalid_username", message: usernameErr }, { status: 400 });
  }
  const pwdErr = validatePasswordStrength(parsed.data.password);
  if (pwdErr) {
    return NextResponse.json({ error: "weak_password", message: pwdErr }, { status: 400 });
  }

  const inviteToken = parsed.data.inviteToken?.trim();
  if (!inviteToken) {
    return NextResponse.json({ error: "invite_required" }, { status: 400 });
  }

  const resolved = await resolvePortalInviteByToken(inviteToken);
  if (!resolved.ok) {
    return NextResponse.json({ error: "invite_invalid", reason: resolved.reason }, { status: 400 });
  }

  const pendingHash = await readPendingInviteHash();
  if (pendingHash) {
    const expected = hashPortalInviteToken(inviteToken);
    if (pendingHash !== expected) {
      return NextResponse.json({ error: "invite_mismatch" }, { status: 400 });
    }
  }

  const loginUsername = normalizeLoginUsername(parsed.data.loginUsername);
  const existing = await scorpDb.user.findUnique({ where: { loginUsername } });
  if (existing) {
    return NextResponse.json({ error: "username_taken" }, { status: 409 });
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const user = await scorpDb.user.create({
    data: {
      loginUsername,
      passwordHash,
      profile: {
        create: {
          displayName: parsed.data.displayName.trim(),
          profileStatus: ProfileStatus.DRAFT,
        },
      },
    },
  });

  const fulfill = await fulfillPortalInviteForUser(resolved.invite.id, user.id);
  await clearPendingInviteCookie();

  if ("error" in fulfill) {
    return NextResponse.json({ error: fulfill.error }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    redirectPath: fulfill.redirectPath,
    userId: user.id,
  });
}