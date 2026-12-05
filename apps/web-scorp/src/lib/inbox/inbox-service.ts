import type { InboxMessageVisibility, InboxSubjectKind, InboxThreadStatus } from "@khalandras/db-scorp";
import {
  InboxThreadSource,
  scorpDb,
} from "@khalandras/db-scorp";
import type { InboxAccessUser } from "@/lib/inbox/inbox-access";
import { isInboxStaff } from "@/lib/inbox/inbox-access";

export type CreatePublicThreadInput = {
  subjectKind: InboxSubjectKind;
  title: string;
  senderName: string;
  senderContact?: string;
  message: string;
};

export async function createPublicInboxThread(input: CreatePublicThreadInput) {
  return scorpDb.$transaction(async (tx) => {
    const thread = await tx.inboxThread.create({
      data: {
        subjectKind: input.subjectKind,
        title: input.title.slice(0, 200),
        source: InboxThreadSource.PUBLIC_FORM,
        status: "WAITING_CABINET",
        publicSenderName: input.senderName.slice(0, 120),
        publicSenderContact: input.senderContact?.slice(0, 200) || null,
      },
    });
    await tx.inboxMessage.create({
      data: {
        threadId: thread.id,
        body: input.message,
        visibility: "CLIENT",
      },
    });
    return thread;
  });
}

export type CreatePortalThreadInput = {
  title: string;
  subjectKind?: InboxSubjectKind;
  message: string;
  author: InboxAccessUser;
  matterId?: string;
  organizationId?: string;
  clientRecordId?: string;
};

export async function createPortalInboxThread(input: CreatePortalThreadInput) {
  const staff = isInboxStaff(input.author);
  return scorpDb.$transaction(async (tx) => {
    const thread = await tx.inboxThread.create({
      data: {
        subjectKind: input.subjectKind ?? "GENERAL",
        title: input.title.slice(0, 200),
        source: InboxThreadSource.PORTAL,
        status: staff ? "WAITING_CLIENT" : "WAITING_CABINET",
        clientUserId: staff ? null : input.author.id,
        matterId: input.matterId || null,
        organizationId: input.organizationId || null,
        clientRecordId: input.clientRecordId || null,
      },
    });
    await tx.inboxMessage.create({
      data: {
        threadId: thread.id,
        body: input.message,
        visibility: "CLIENT",
        authorUserId: input.author.id,
      },
    });
    return thread;
  });
}

export async function addInboxMessage(opts: {
  threadId: string;
  body: string;
  authorUserId: string;
  visibility: InboxMessageVisibility;
  nextStatus?: InboxThreadStatus;
}) {
  return scorpDb.$transaction(async (tx) => {
    const msg = await tx.inboxMessage.create({
      data: {
        threadId: opts.threadId,
        body: opts.body,
        visibility: opts.visibility,
        authorUserId: opts.authorUserId,
      },
    });
    if (opts.nextStatus) {
      await tx.inboxThread.update({
        where: { id: opts.threadId },
        data: {
          status: opts.nextStatus,
          updatedAt: new Date(),
          closedAt: opts.nextStatus === "CLOSED" ? new Date() : null,
        },
      });
    } else {
      await tx.inboxThread.update({
        where: { id: opts.threadId },
        data: { updatedAt: new Date() },
      });
    }
    return msg;
  });
}

export async function patchInboxThread(
  threadId: string,
  data: {
    status?: InboxThreadStatus;
    assignedToUserId?: string | null;
    matterId?: string | null;
    organizationId?: string | null;
    clientRecordId?: string | null;
  },
) {
  return scorpDb.inboxThread.update({
    where: { id: threadId },
    data: {
      ...data,
      closedAt: data.status === "CLOSED" ? new Date() : data.status ? null : undefined,
      updatedAt: new Date(),
    },
  });
}