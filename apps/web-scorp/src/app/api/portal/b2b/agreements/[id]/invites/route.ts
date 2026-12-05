import { NextResponse } from "next/server";
import { getB2bApiUser } from "@/lib/b2b/b2b-api-auth";
import { createB2bSignerInvite } from "@/lib/b2b/inter-org-agreement-workflow";
import { portalInviteAbsoluteUrl } from "@/lib/portal-invite";
import { scorpPublicBaseUrl } from "@/lib/scorp-public-url";

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const { id } = await ctx.params;

  let targetOrgId: string | undefined;
  try {
    const body = await request.json();
    targetOrgId = typeof body.targetOrgId === "string" ? body.targetOrgId.trim() : undefined;
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  if (!targetOrgId) return NextResponse.json({ error: "target_org_required" }, { status: 400 });

  try {
    const { token } = await createB2bSignerInvite(authResult.user, id, targetOrgId);
    const url = portalInviteAbsoluteUrl(token, scorpPublicBaseUrl());
    return NextResponse.json({ url });
  } catch (e) {
    const code = e instanceof Error ? e.message : "error";
    return NextResponse.json({ error: code }, { status: code === "forbidden" ? 403 : 400 });
  }
}