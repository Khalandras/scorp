import { auth } from "@/auth";
import { canEditCommisPresence, canViewCommisBordereau } from "@/lib/commis/commis-presence-access";
import type { MatterAccessUser } from "@/lib/matter-access";
import { scorpDb } from "@khalandras/db-scorp";
import { NextResponse } from "next/server";

async function loadPortalUser(): Promise<MatterAccessUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await scorpDb.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, siteRole: true, isCeo: true, khandralasModerator: true },
  });
  return user;
}

export async function getCommisPresenceApiUser() {
  const user = await loadPortalUser();
  if (!user) {
    return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  }
  if (!canEditCommisPresence(user)) {
    return { error: NextResponse.json({ error: "forbidden" }, { status: 403 }) };
  }
  return { user };
}

export async function getCommisBordereauApiUser() {
  const user = await loadPortalUser();
  if (!user) {
    return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  }
  if (!canViewCommisBordereau(user)) {
    return { error: NextResponse.json({ error: "forbidden" }, { status: 403 }) };
  }
  return { user };
}