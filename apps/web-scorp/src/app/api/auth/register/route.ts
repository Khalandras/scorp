import { NextResponse } from "next/server";
import { ProfileStatus, scorpDb } from "@khalandras/db-scorp";
import { hashPassword, validatePasswordStrength } from "@/lib/portal/password";
import { normalizeLoginUsername, validateLoginUsername } from "@/lib/portal/login-username";
import { hashPortalInviteToken } from "@/lib/portal-invite";
import { resolvePortalInviteByToken } from "@/lib/portal/resolve-portal-invite";
import { fulfillPortalInviteForUser } from "@/lib/portal/fulfill-portal-invite";
import { messageForInviteFulfillError } from "@/lib/portal/invite-fulfill-errors";
import { clearPendingInviteCookie, readPendingInviteHash } from "@/lib/portal/pending-invite-cookie";
import { z } from "zod";

const bodySchema = z.object({
  loginUsername: z.string().min(3).max(32),
  password: z.string().min(12).max(200),
  displayName: z.string().min(2).max(120).optional(),
  civilName: z.string().min(2).max(120).optional(),
  inviteToken: z.string().min(16).max(128).optional(),
});

function fulfillErrorMessage(code: string): string {
  return messageForInviteFulfillError(code);
}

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

  const displayName = (parsed.data.civilName ?? parsed.data.displayName ?? "").trim();
  if (!displayName) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const inviteToken = parsed.data.inviteToken?.trim();
  let resolvedInvite: Awaited<ReturnType<typeof resolvePortalInviteByToken>> | null = null;

  if (inviteToken) {
    resolvedInvite = await resolvePortalInviteByToken(inviteToken);
    if (!resolvedInvite.ok) {
      return NextResponse.json(
        {
          error: "invite_invalid",
          message: fulfillErrorMessage("invite_invalid"),
          reason: resolvedInvite.reason,
        },
        { status: 400 },
      );
    }
    const pendingHash = await readPendingInviteHash();
    if (pendingHash) {
      const expected = hashPortalInviteToken(inviteToken);
      if (pendingHash !== expected) {
        return NextResponse.json(
          {
            error: "invite_mismatch",
            message: "Ouvrez d'abord le lien d'invitation reçu, puis créez le compte depuis cette page.",
          },
          { status: 400 },
        );
      }
    }
  }

  const loginUsername = normalizeLoginUsername(parsed.data.loginUsername);
  const existing = await scorpDb.user.findUnique({ where: { loginUsername } });
  if (existing) {
    return NextResponse.json(
      { error: "username_taken", message: "Cet identifiant est déjà pris." },
      { status: 409 },
    );
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const user = await scorpDb.user.create({
    data: {
      loginUsername,
      passwordHash,
      profile: {
        create: {
          displayName,
          profileStatus: ProfileStatus.DRAFT,
        },
      },
    },
  });

  if (inviteToken && resolvedInvite?.ok) {
    const fulfill = await fulfillPortalInviteForUser(resolvedInvite.invite.id, user.id);
    await clearPendingInviteCookie();

    if ("error" in fulfill) {
      await scorpDb.user.delete({ where: { id: user.id } }).catch(() => null);
      return NextResponse.json(
        { error: fulfill.error, message: fulfillErrorMessage(fulfill.error) },
        { status: 400 },
      );
    }

    return NextResponse.json({
      ok: true,
      redirectPath: fulfill.redirectPath,
      userId: user.id,
    });
  }

  await clearPendingInviteCookie().catch(() => null);

  return NextResponse.json({
    ok: true,
    next: "/onboarding",
    userId: user.id,
  });
}