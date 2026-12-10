import { NextResponse } from "next/server";
import { getContractsApiUser } from "@/lib/contracts/api-auth";
import { isContractsStaff } from "@/lib/contracts/access";
import { assertCrmTargetsAccess } from "@/lib/portal/crm-access";
import { createCrmInteraction, listCrmInteractionLogs } from "@/lib/portal/crm-interactions";
import { CrmInteractionKind } from "@khalandras/db-scorp";
import { z } from "zod";

const postSchema = z.object({
  organizationId: z.string().min(1).optional(),
  clientRecordId: z.string().min(1).optional(),
  matterId: z.string().min(1).optional(),
  kind: z.nativeEnum(CrmInteractionKind).optional(),
  summary: z.string().min(1).max(500),
});

export async function GET(request: Request) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  if (!isContractsStaff(user)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const url = new URL(request.url);
  const organizationId = url.searchParams.get("organizationId") ?? undefined;
  const clientRecordId = url.searchParams.get("clientRecordId") ?? undefined;
  const matterId = url.searchParams.get("matterId") ?? undefined;

  try {
    await assertCrmTargetsAccess(user, { organizationId, clientRecordId, matterId });
  } catch {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const logs = await listCrmInteractionLogs({
    organizationId,
    clientRecordId,
    matterId,
    take: 15,
  });

  return NextResponse.json({
    logs: logs.map((l) => ({
      id: l.id,
      kind: l.kind,
      summary: l.summary,
      createdAt: l.createdAt.toISOString(),
      authorName:
        l.author.profile?.displayName ?? l.author.discordUsername ?? "Cabinet",
    })),
  });
}

export async function POST(request: Request) {
  const authResult = await getContractsApiUser();
  if ("error" in authResult) return authResult.error;
  const { user } = authResult;
  if (!isContractsStaff(user)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const parsed = postSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const { organizationId, clientRecordId, matterId, kind, summary } = parsed.data;
  if (!organizationId && !clientRecordId && !matterId) {
    return NextResponse.json({ error: "invalid_target" }, { status: 400 });
  }

  try {
    await assertCrmTargetsAccess(user, { organizationId, clientRecordId, matterId });
  } catch (e) {
    const code = e instanceof Error && e.message === "invalid_target" ? 400 : 403;
    return NextResponse.json({ error: e instanceof Error ? e.message : "forbidden" }, { status: code });
  }

  const log = await createCrmInteraction({
    authorUserId: user.id,
    organizationId,
    clientRecordId,
    matterId,
    kind,
    summary,
  });

  return NextResponse.json({
    log: {
      id: log.id,
      kind: log.kind,
      summary: log.summary,
      createdAt: log.createdAt.toISOString(),
    },
  });
}