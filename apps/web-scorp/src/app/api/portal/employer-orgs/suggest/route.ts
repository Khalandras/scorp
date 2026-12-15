import { NextResponse } from "next/server";
import { getContractsApiUser } from "@/lib/contracts/api-auth";
import { canAccessContractsModule, isContractsStaff } from "@/lib/contracts/access";
import { listAccessibleEmployerOrganizations } from "@/lib/portal-employer-access";
import { scorpDb } from "@khalandras/db-scorp";

const registrySelect = {
  id: true,
  displayName: true,
  legalName: true,
  defaultSectorId: true,
  representativeName: true,
  ownerUserId: true,
} as const;

async function registrySearch(q: string) {
  return scorpDb.employerOrganization.findMany({
    where: {
      status: "ACTIVE",
      OR: [
        { displayName: { contains: q, mode: "insensitive" } },
        { legalName: { contains: q, mode: "insensitive" } },
      ],
    },
    take: 8,
    orderBy: { displayName: "asc" },
    select: registrySelect,
  });
}

export async function GET(req: Request) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;

  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const scope = url.searchParams.get("scope");
  const scopeAccessible = scope === "accessible";
  const scopeRegistry = scope === "registry";

  if (q.length < 2) {
    return NextResponse.json({ items: [] });
  }

  if (scopeRegistry) {
    if (!canAccessContractsModule(user)) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    if (!isContractsStaff(user)) {
      const accessible = await listAccessibleEmployerOrganizations(user);
      if (accessible.length === 0) {
        return NextResponse.json({ error: "forbidden" }, { status: 403 });
      }
    }
    const items = await registrySearch(q);
    return NextResponse.json({ items });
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
    const items = await registrySearch(q);
    return NextResponse.json({
      items: items.map(({ representativeName: _r, defaultSectorId: _s, ...rest }) => rest),
    });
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