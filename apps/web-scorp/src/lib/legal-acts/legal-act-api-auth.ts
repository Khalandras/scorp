import { auth } from "@/auth";
import { isStaffMatterUser } from "@/lib/matter-access";
import type { MatterAccessUser } from "@/lib/matter-access";
import { scorpDb } from "@khalandras/db-scorp";
import { NextResponse } from "next/server";

export async function getLegalActApiUser(): Promise<
  { user: MatterAccessUser & { id: string } } | { error: NextResponse }
> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  }
  const user = await scorpDb.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, siteRole: true, isCeo: true, khandralasModerator: true },
  });
  if (!user || !isStaffMatterUser(user)) {
    return { error: NextResponse.json({ error: "forbidden" }, { status: 403 }) };
  }
  return { user };
}