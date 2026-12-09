import { MatterParticipantRole, scorpDb } from "@khalandras/db-scorp";

export async function listMatterParticipants(matterId: string) {
  return scorpDb.matterParticipant.findMany({
    where: { matterId },
    orderBy: { createdAt: "asc" },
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
  return scorpDb.matterParticipant.create({
    data: {
      matterId,
      clientRecordId,
      role: MatterParticipantRole.CLIENT_PRINCIPAL,
      displayName: client.displayName,
    },
  });
}