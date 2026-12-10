import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { searchPortalUsers } from "@/lib/portal/user-suggest";
import { canManageAssignments } from "@/lib/matter-access";
import { isContractsStaff } from "@/lib/contracts/access";
import { canManageOrgGovernance } from "@/lib/portal/org-governance-auth";
import { scorpDb } from "@khalandras/db-scorp";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.isBanned) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const user = await scorpDb.user.findUnique({ where: { id: session.user.id } });
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const q = url.searchParams.get("q") ?? "";
  const orgId = url.searchParams.get("organizationId")?.trim() ?? "";
  const context = url.searchParams.get("context")?.trim() ?? "";

  if (orgId) {
    if (!(await canManageOrgGovernance(user, orgId))) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
  } else if (context === "client_link") {
    if (!canManageAssignments(user)) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
  } else if (!isContractsStaff(user)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  if (q.length < 1) {
    return NextResponse.json({ items: [] });
  }

  const items = await searchPortalUsers(q, 20);

  if (orgId) {
    const members = await scorpDb.organizationMember.findMany({
      where: { organizationId: orgId, status: "ACTIVE" },
      select: { userId: true },
    });
    const activeIds = new Set(members.map((m) => m.userId));
    return NextResponse.json({ items: items.filter((i) => !activeIds.has(i.id)) });
  }

  return NextResponse.json({ items });
}