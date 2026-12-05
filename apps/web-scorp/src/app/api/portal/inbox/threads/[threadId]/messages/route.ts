import { NextResponse } from "next/server";
import { getInboxApiUser } from "@/lib/inbox/api-auth";
import {
  assertInboxThreadAccess,
  canManageInboxThread,
  canPostInternalNote,
} from "@/lib/inbox/inbox-access";
import { storeInboxAttachment } from "@/lib/inbox/attachments";
import { addInboxMessage } from "@/lib/inbox/inbox-service";
import { InboxMessageVisibility, scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ threadId: string }> };

export async function POST(request: Request, ctx: Ctx) {
  const auth = await getInboxApiUser();
  if ("error" in auth) return auth.error;
  const { threadId } = await ctx.params;
  await assertInboxThreadAccess(auth.user, threadId);

  const contentType = request.headers.get("content-type") ?? "";
  let body = "";
  let visibility: InboxMessageVisibility = "CLIENT";
  const files: File[] = [];

  if (contentType.includes("multipart/form-data")) {
    const fd = await request.formData();
    body = String(fd.get("body") ?? "").trim();
    const vis = String(fd.get("visibility") ?? "CLIENT");
    if (vis === "INTERNAL_NOTE") visibility = "INTERNAL_NOTE";
    for (const entry of fd.getAll("files")) {
      if (entry instanceof File && entry.size > 0) files.push(entry);
    }
  } else {
    let json: { body?: string; visibility?: InboxMessageVisibility };
    try {
      json = await request.json();
    } catch {
      return NextResponse.json({ error: "Corps invalide" }, { status: 400 });
    }
    body = json.body?.trim() ?? "";
    if (json.visibility === "INTERNAL_NOTE") visibility = "INTERNAL_NOTE";
  }

  if (!body && files.length === 0) {
    return NextResponse.json({ error: "Message vide" }, { status: 400 });
  }
  if (visibility === "INTERNAL_NOTE" && !canPostInternalNote(auth.user)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const staff = canManageInboxThread(auth.user);
  const nextStatus = staff
    ? visibility === "INTERNAL_NOTE"
      ? undefined
      : ("WAITING_CLIENT" as const)
    : ("WAITING_CABINET" as const);

  const msg = await addInboxMessage({
    threadId,
    body: body || "(pièce jointe)",
    authorUserId: auth.user.id,
    visibility,
    nextStatus: visibility === "INTERNAL_NOTE" ? undefined : nextStatus,
  });

  const attachments = [];
  for (const file of files.slice(0, 5)) {
    try {
      const meta = await storeInboxAttachment(threadId, file);
      const row = await scorpDb.inboxAttachment.create({
        data: { messageId: msg.id, ...meta },
      });
      attachments.push(row);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Pièce refusée";
      return NextResponse.json({ error: message }, { status: 400 });
    }
  }

  return NextResponse.json({ messageId: msg.id, attachments }, { status: 201 });
}