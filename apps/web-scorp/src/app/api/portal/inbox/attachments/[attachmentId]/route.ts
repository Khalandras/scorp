import { NextResponse } from "next/server";
import { getInboxApiUser } from "@/lib/inbox/api-auth";
import { userCanAccessInboxThread } from "@/lib/inbox/inbox-access";
import { readScorpMedia } from "@/lib/storage/scorp-storage";
import { scorpDb } from "@khalandras/db-scorp";

type Ctx = { params: Promise<{ attachmentId: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const auth = await getInboxApiUser();
  if ("error" in auth) return auth.error;
  const { attachmentId } = await ctx.params;

  const attachment = await scorpDb.inboxAttachment.findUnique({
    where: { id: attachmentId },
    include: { message: { include: { thread: true } } },
  });
  if (!attachment) return new NextResponse(null, { status: 404 });

  if (!(await userCanAccessInboxThread(auth.user, attachment.message.threadId))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  if (attachment.message.visibility === "INTERNAL_NOTE" && auth.user.siteRole === "CLIENT") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const file = await readScorpMedia(attachment.storageKey);
  if (!file) return new NextResponse(null, { status: 404 });

  return new NextResponse(new Uint8Array(file.data), {
    status: 200,
    headers: {
      "Content-Type": attachment.mimeType,
      "Content-Disposition": `attachment; filename="${attachment.fileName}"`,
      "Cache-Control": "private, max-age=60",
    },
  });
}