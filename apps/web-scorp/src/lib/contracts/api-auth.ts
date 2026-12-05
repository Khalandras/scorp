import { auth } from "@/auth";
import { hasMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";
import { NextResponse } from "next/server";
import { canAccessContractsModule } from "@/lib/contracts/access";

export async function getContractsApiUser() {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  }
  const user = await scorpDb.user.findUnique({ where: { id: session.user.id } });
  if (!user || !canAccessContractsModule(user)) {
    return { error: NextResponse.json({ error: "forbidden" }, { status: 403 }) };
  }
  return { user };
}

export function isManagerPlus(siteRole: SiteRole): boolean {
  return hasMinRole(siteRole, SiteRole.MANAGER);
}