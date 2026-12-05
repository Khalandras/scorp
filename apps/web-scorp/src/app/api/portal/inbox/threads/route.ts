import { NextResponse } from "next/server";
import { getInboxApiUser } from "@/lib/inbox/api-auth";
import { inboxListWhere, mergeInboxFilter } from "@/lib/inbox/inbox-access";
import { createPortalInboxThread } from "@/lib/inbox/inbox-service";
import { InboxSubjectKind, InboxThreadStatus, scorpDb } from "@khalandras/db-scorp";
import type { Prisma } from "@khalandras/db-scorp";

export async function GET(request: Request) {
  const auth = await getInboxApiUser();
  if ("error" in auth) return auth.error;
  const { user } = auth;
  const url = new URL(request.url);
  const status = url.searchParams.get("status") as InboxThreadStatus | null;
  const matterId = url.searchParams.get("matterId") ?? undefined;
  const organizationId = url.searchParams.get("organizationId") ?? undefined;
  const clientRecordId = url.searchParams.get("clientRecordId") ?? undefined;

  const base = await inboxListWhere(user);
  const where = mergeInboxFilter(base, { matterId, organizationId, clientRecordId });
  const full: Prisma.InboxThreadWhereInput = status ? { AND: [where, { status }] } : where;

  const threads = await scorpDb.inboxThread.findMany({
    where: full,
    orderBy: { updatedAt: "desc" },
    take: 80,
    select: {
      id: true,
      title: true,
      subjectKind: true,
      status: true,
      source: true,
      updatedAt: true,
      publicSenderName: true,
      matterId: true,
      organizationId: true,
    },
  });
  return NextResponse.json({ threads });
}

export async function POST(request: Request) {
  const auth = await getInboxApiUser();
  if ("error" in auth) return auth.error;
  const { user } = auth;

  let body: {
    title?: string;
    message?: string;
    subjectKind?: InboxSubjectKind;
    matterId?: string;
    organizationId?: string;
    clientRecordId?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps invalide" }, { status: 400 });
  }

  const message = body.message?.trim();
  const title = body.title?.trim() || "Message au cabinet";
  if (!message || message.length < 3) {
    return NextResponse.json({ error: "Message requis" }, { status: 400 });
  }

  const thread = await createPortalInboxThread({
    title,
    message,
    subjectKind: body.subjectKind,
    author: user,
    matterId: body.matterId,
    organizationId: body.organizationId,
    clientRecordId: body.clientRecordId,
  });

  return NextResponse.json({ threadId: thread.id }, { status: 201 });
}