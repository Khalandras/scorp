import {
  CrmInteractionKind,
  type CrmInteractionLog,
  scorpDb,
} from "@khalandras/db-scorp";

export type CreateCrmInteractionInput = {
  authorUserId: string;
  organizationId?: string | null;
  clientRecordId?: string | null;
  matterId?: string | null;
  kind?: CrmInteractionKind;
  summary: string;
};

export async function createCrmInteraction(
  input: CreateCrmInteractionInput,
): Promise<CrmInteractionLog> {
  const summary = input.summary.trim().slice(0, 500);
  const now = new Date();

  return scorpDb.$transaction(async (tx) => {
    const log = await tx.crmInteractionLog.create({
      data: {
        authorUserId: input.authorUserId,
        organizationId: input.organizationId ?? null,
        clientRecordId: input.clientRecordId ?? null,
        matterId: input.matterId ?? null,
        kind: input.kind ?? CrmInteractionKind.NOTE,
        summary,
      },
    });

    if (input.organizationId) {
      await tx.employerOrganization.update({
        where: { id: input.organizationId },
        data: { lastInteractionAt: now },
      });
    }

    return log;
  });
}

export async function listCrmInteractionLogs(input: {
  organizationId?: string;
  clientRecordId?: string;
  matterId?: string;
  take?: number;
}) {
  const take = input.take ?? 10;
  const where = input.organizationId
    ? { organizationId: input.organizationId }
    : input.clientRecordId
      ? { clientRecordId: input.clientRecordId }
      : input.matterId
        ? { matterId: input.matterId }
        : null;
  if (!where) return [];

  return scorpDb.crmInteractionLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take,
    include: {
      author: { include: { profile: true } },
    },
  });
}