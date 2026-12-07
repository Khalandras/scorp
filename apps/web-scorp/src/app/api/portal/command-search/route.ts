import { NextResponse } from "next/server";
import { isStaffMatterUser } from "@/lib/matter-access";
import { listAccessibleEmployerOrganizations } from "@/lib/portal-employer-access";
import { requireUser } from "@/lib/session";
import { scorpDb } from "@khalandras/db-scorp";

export async function GET(req: Request) {
  const { user } = await requireUser();
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  if (q.length < 1) {
    return NextResponse.json({ matters: [], clients: [], orgs: [] });
  }

  const staff = isStaffMatterUser(user);

  const [matters, clients, orgs] = await Promise.all([
    staff
      ? scorpDb.matter.findMany({
          where: {
            OR: [
              { number: { contains: q, mode: "insensitive" } },
              { title: { contains: q, mode: "insensitive" } },
              { clientRecord: { displayName: { contains: q, mode: "insensitive" } } },
            ],
          },
          take: 8,
          orderBy: { updatedAt: "desc" },
          select: { id: true, number: true, title: true },
        })
      : Promise.resolve([]),
    staff
      ? scorpDb.clientRecord.findMany({
          where: { displayName: { contains: q, mode: "insensitive" } },
          take: 8,
          orderBy: { displayName: "asc" },
          select: { id: true, displayName: true },
        })
      : Promise.resolve([]),
    listAccessibleEmployerOrganizations(user).then((rows) =>
      rows
        .filter(
          (o) =>
            o.displayName.toLowerCase().includes(q.toLowerCase()) ||
            o.legalName.toLowerCase().includes(q.toLowerCase()),
        )
        .slice(0, 8)
        .map((o) => ({ id: o.id, displayName: o.displayName, legalName: o.legalName })),
    ),
  ]);

  return NextResponse.json({
    matters: matters.map((m) => ({
      id: m.id,
      label: `${m.number} · ${m.title}`,
      href: `/portal/matters/${m.id}`,
    })),
    clients: clients.map((c) => ({
      id: c.id,
      label: c.displayName,
      href: `/portal/clients/${c.id}`,
    })),
    orgs: orgs.map((o) => ({
      id: o.id,
      label: o.displayName,
      href: `/portal/tools/contracts/org/${o.id}`,
    })),
  });
}