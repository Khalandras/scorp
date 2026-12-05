import { NextResponse } from "next/server";
import { getContractsApiUser } from "@/lib/contracts/api-auth";
import { isContractsStaff } from "@/lib/contracts/access";
import { listAccessibleEmployerOrganizations } from "@/lib/portal-employer-access";
import { scorpDb } from "@khalandras/db-scorp";

export async function GET(req: Request) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;

  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const scopeAccessible = url.searchParams.get("scope") === "accessible";
  if (q.length < 2) {
    return NextResponse.json({ items: [] });
  }

  if (isContractsStaff(user)) {
    if (scopeAccessible) {
      const accessible = await listAccessibleEmployerOrganizations(user);
      const needle = q.toLowerCase();
      const items = accessible
        .filter(
          (o) =>
            o.displayName.toLowerCase().includes(needle) ||
            o.legalName.toLowerCase().includes(needle),
        )
        .slice(0, 8)
        .map((o) => ({ id: o.id, displayName: o.displayName, legalName: o.legalName }));
      return NextResponse.json({ items });
    }
    const items = await scorpDb.employerOrganization.findMany({
      where: {
        OR: [
          { displayName: { contains: q, mode: "insensitive" } },
          { legalName: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 8,
      orderBy: { displayName: "asc" },
      select: { id: true, displayName: true, legalName: true },
    });
    return NextResponse.json({ items });
  }

  const accessible = await listAccessibleEmployerOrganizations(user);
  const needle = q.toLowerCase();
  const items = accessible
    .filter(
      (o) =>
        o.displayName.toLowerCase().includes(needle) || o.legalName.toLowerCase().includes(needle),
    )
    .slice(0, 8)
    .map((o) => ({ id: o.id, displayName: o.displayName, legalName: o.legalName }));

  return NextResponse.json({ items });
}