import { auth } from "@/auth";
import { canGenerateAdminMandates } from "@/lib/admin/mandate-access";
import type { MatterAccessUser } from "@/lib/matter-access";
import { scorpDb } from "@khalandras/db-scorp";
import { NextResponse } from "next/server";

async function loadUser(): Promise<MatterAccessUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  return scorpDb.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, siteRole: true, isCeo: true, khandralasModerator: true },
  });
}

export async function getAdminMandateApiUser() {
  const user = await loadUser();
  if (!user) {
    return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  }
  if (!canGenerateAdminMandates(user)) {
    return { error: NextResponse.json({ error: "forbidden" }, { status: 403 }) };
  }
  return { user };
}