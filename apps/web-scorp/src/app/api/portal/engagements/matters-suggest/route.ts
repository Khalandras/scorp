import { NextResponse } from "next/server";
import { buildMatterListWhere } from "@/lib/matter-list-query";
import { loadClientOrgContext } from "@/lib/org/client-org-context";
import { getEngagementApiUser } from "@/lib/engagements/engagement-api-auth";
import { scorpDb } from "@khalandras/db-scorp";

export async function GET(request: Request) {
  const authResult = await getEngagementApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;

  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 1) {
    return NextResponse.json({ items: [] });
  }

  const orgContext = await loadClientOrgContext(user.id);
  const baseWhere = buildMatterListWhere(user, {}, orgContext);
  const rows = await scorpDb.matter.findMany({
    where: {
      AND: [
        baseWhere,
        {
          OR: [
            { number: { contains: q, mode: "insensitive" } },
            { title: { contains: q, mode: "insensitive" } },
          ],
        },
      ],
    },
    orderBy: { updatedAt: "desc" },
    take: 15,
    select: { id: true, number: true, title: true, organizationId: true },
  });

  const items = rows.map((r) => ({
    id: r.id,
    number: r.number,
    title: r.title,
    organizationId: r.organizationId,
  }));

  return NextResponse.json({ items });
}