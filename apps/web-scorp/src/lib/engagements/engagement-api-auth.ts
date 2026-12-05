import { auth } from "@/auth";
import { canAccessEngagementTemplate, canGenerateEngagements } from "@/lib/engagements/engagement-access";
import type { MatterAccessUser } from "@/lib/matter-access";
import { hasMinRole } from "@/lib/session";
import { scorpDb, SiteRole } from "@khalandras/db-scorp";
import { NextResponse } from "next/server";

async function loadUser(): Promise<MatterAccessUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  return scorpDb.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, siteRole: true, isCeo: true, khandralasModerator: true },
  });
}

export async function getEngagementApiUser() {
  const user = await loadUser();
  if (!user) {
    return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  }
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT) && !user.khandralasModerator && !user.isCeo) {
    return { error: NextResponse.json({ error: "forbidden" }, { status: 403 }) };
  }
  return { user };
}

export async function requireEngagementTemplateAccess(templateId: string) {
  const authResult = await getEngagementApiUser();
  if ("error" in authResult) return authResult;
  if (!canAccessEngagementTemplate(authResult.user, templateId)) {
    return { error: NextResponse.json({ error: "forbidden" }, { status: 403 }) };
  }
  return authResult;
}

export async function requireEngagementGenerateUser() {
  const authResult = await getEngagementApiUser();
  if ("error" in authResult) return authResult;
  if (!canGenerateEngagements(authResult.user)) {
    return { error: NextResponse.json({ error: "forbidden" }, { status: 403 }) };
  }
  return authResult;
}