import { MatterParticipantRole, scorpDb, type Prisma } from "@khalandras/db-scorp";

export async function listMatterParticipants(matterId: string) {
  return scorpDb.matterParticipant.findMany({
    where: { matterId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      clientRecord: { select: { id: true, displayName: true } },
      organization: { select: { id: true, displayName: true } },
    },
  });
}

export async function upsertClientPrincipal(matterId: string, clientRecordId: string) {
  const existing = await scorpDb.matterParticipant.findFirst({
    where: { matterId, role: MatterParticipantRole.CLIENT_PRINCIPAL },
  });
  if (existing) return existing;
  const client = await scorpDb.clientRecord.findUnique({
    where: { id: clientRecordId },
    select: { displayName: true },
  });
  if (!client) throw new Error("client_not_found");
  const count = await scorpDb.matterParticipant.count({ where: { matterId } });
  return scorpDb.matterParticipant.create({
    data: {
      matterId,
      clientRecordId,
      role: MatterParticipantRole.CLIENT_PRINCIPAL,
      displayName: client.displayName,
      sortOrder: count,
    },
  });
}

export type CreateMatterParticipantInput = {
  role: MatterParticipantRole;
  displayName: string;
  clientRecordId?: string | null;
  organizationId?: string | null;
  notes?: string | null;
};

export async function createMatterParticipant(matterId: string, input: CreateMatterParticipantInput) {
  if (input.role === MatterParticipantRole.CLIENT_PRINCIPAL) {
    const dup = await scorpDb.matterParticipant.findFirst({
      where: { matterId, role: MatterParticipantRole.CLIENT_PRINCIPAL },
    });
    if (dup) throw new Error("client_principal_exists");
  }
  const count = await scorpDb.matterParticipant.count({ where: { matterId } });
  return scorpDb.matterParticipant.create({
    data: {
      matterId,
      role: input.role,
      displayName: input.displayName.trim(),
      clientRecordId: input.clientRecordId ?? null,
      organizationId: input.organizationId ?? null,
      notes: input.notes ?? null,
      sortOrder: count,
    },
    include: {
      clientRecord: { select: { id: true, displayName: true } },
      organization: { select: { id: true, displayName: true } },
    },
  });
}

export async function updateMatterParticipant(
  matterId: string,
  participantId: string,
  data: Prisma.MatterParticipantUpdateInput & { role?: MatterParticipantRole },
) {
  const row = await scorpDb.matterParticipant.findFirst({ where: { id: participantId, matterId } });
  if (!row) return null;
  if (data.role === MatterParticipantRole.CLIENT_PRINCIPAL && row.role !== MatterParticipantRole.CLIENT_PRINCIPAL) {
    const dup = await scorpDb.matterParticipant.findFirst({
      where: { matterId, role: MatterParticipantRole.CLIENT_PRINCIPAL },
    });
    if (dup) throw new Error("client_principal_exists");
  }
  return scorpDb.matterParticipant.update({
    where: { id: participantId },
    data,
    include: {
      clientRecord: { select: { id: true, displayName: true } },
      organization: { select: { id: true, displayName: true } },
    },
  });
}