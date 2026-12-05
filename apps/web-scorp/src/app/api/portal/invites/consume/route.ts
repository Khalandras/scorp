import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { resolvePortalInviteByToken } from "@/lib/portal/resolve-portal-invite";
import { fulfillPortalInviteForUser } from "@/lib/portal/fulfill-portal-invite";
import { z } from "zod";

const bodySchema = z.object({
  inviteToken: z.string().min(16).max(128),
});

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId || session?.isBanned) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const resolved = await resolvePortalInviteByToken(parsed.data.inviteToken);
  if (!resolved.ok) {
    return NextResponse.json({ error: "invite_invalid", reason: resolved.reason }, { status: 400 });
  }

  const fulfill = await fulfillPortalInviteForUser(resolved.invite.id, userId);
  if ("error" in fulfill) {
    return NextResponse.json({ error: fulfill.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true, redirectPath: fulfill.redirectPath });
}