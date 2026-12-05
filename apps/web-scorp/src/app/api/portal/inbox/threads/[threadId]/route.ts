import { NextResponse } from "next/server";
import { getInboxApiUser } from "@/lib/inbox/api-auth";
import {
  assertInboxThreadAccess,
  canManageInboxThread,
  userCanAccessInboxThread,
} from "@/lib/inbox/inbox-access";
import { patchInboxThread } from "@/lib/inbox/inbox-service";
import { InboxThreadStatus, scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ threadId: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const auth = await getInboxApiUser();
  if ("error" in auth) return auth.error;
  const { threadId } = await ctx.params;
  if (!(await userCanAccessInboxThread(auth.user, threadId))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const staff = canManageInboxThread(auth.user);
  const thread = await scorpDb.inboxThread.findUnique({
    where: { id: threadId },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        include: {
          attachments: true,
          author: { include: { profile: true } },
        },
      },
      assignedTo: { include: { profile: true } },
      matter: { select: { id: true, number: true, title: true } },
      organization: { select: { id: true, displayName: true } },
    },
  });
  if (!thread) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const messages = thread.messages.filter((m) => staff || m.visibility === "CLIENT");

  return NextResponse.json({
    thread: {
      ...thread,
      messages,
    },
    canManage: staff,
  });
}

export async function PATCH(request: Request, ctx: Ctx) {
  const auth = await getInboxApiUser();
  if ("error" in auth) return auth.error;
  if (!canManageInboxThread(auth.user)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { threadId } = await ctx.params;
  await assertInboxThreadAccess(auth.user, threadId);

  let body: {
    status?: InboxThreadStatus;
    assignedToUserId?: string | null;
    matterId?: string | null;
    organizationId?: string | null;
    clientRecordId?: string | null;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps invalide" }, { status: 400 });
  }

  const updated = await patchInboxThread(threadId, body);
  return NextResponse.json({ thread: updated });
}