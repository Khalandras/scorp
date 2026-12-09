import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isContractsStaff } from "@/lib/contracts/access";
import { loadClientOrgContext } from "@/lib/org/client-org-context";
import { canManageOrgMembersForOrg } from "@/lib/org/org-leadership";
import { listPendingEmployerClaimsForOrg } from "@/lib/portal/account-claims";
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

  const orgId = new URL(request.url).searchParams.get("orgId")?.trim() ?? "";
  if (!orgId) {
    return NextResponse.json({ error: "invalid_org" }, { status: 400 });
  }

  const staff = isContractsStaff(user);
  const ctx = await loadClientOrgContext(user.id);
  if (!staff && !canManageOrgMembersForOrg(ctx, orgId)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const claims = await listPendingEmployerClaimsForOrg(orgId);
  return NextResponse.json({
    claims: claims.map((c) => ({
      id: c.id,
      requestedOrgRole: c.requestedOrgRole,
      claimedRoleLabel: c.claimedRoleLabel,
      identityNote: c.identityNote,
      createdAt: c.createdAt,
      requester: {
        displayName: c.requester.profile?.displayName ?? c.requester.discordUsername,
      },
    })),
  });
}