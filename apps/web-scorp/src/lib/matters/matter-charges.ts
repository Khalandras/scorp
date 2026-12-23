import { getInfractionById } from "@/lib/legal/seven-sentence/load-corpus";
import { resolveCorpusKey } from "@/lib/legal/legal-corpus";
import {
  MatterChargeProsecutionStatus,
  MatterChargeStrategy,
  scorpDb,
  type Prisma,
} from "@khalandras/db-scorp";

export async function listMatterCharges(matterId: string) {
  return scorpDb.matterCharge.findMany({
    where: { matterId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
}

export type CreateMatterChargeInput = {
  infractionId: string;
  corpusKey?: string;
  qty?: number;
  prosecutionStatus?: MatterChargeProsecutionStatus;
  strategy?: MatterChargeStrategy;
  retained?: boolean;
  attachmentIds?: string[];
  sourceReportAnalysisId?: string;
};

export async function createMatterCharge(matterId: string, matterCorpusKey: string | null, input: CreateMatterChargeInput) {
  const corpusKey = input.corpusKey ?? resolveCorpusKey({ matterCorpus: matterCorpusKey });
  const inf = getInfractionById(input.infractionId, corpusKey);
  if (!inf) throw new Error("infraction_not_found");
  const count = await scorpDb.matterCharge.count({ where: { matterId } });
  return scorpDb.matterCharge.create({
    data: {
      matterId,
      sortOrder: count,
      corpusKey,
      infractionId: inf.id,
      infractionCode: inf.article,
      label: inf.label,
      category: inf.category,
      baseFine: inf.fineBase,
      baseJailMinutes: inf.custodyMinutesBase,
      qty: input.qty ?? 1,
      prosecutionStatus: input.prosecutionStatus ?? MatterChargeProsecutionStatus.MAINTAINED,
      strategy: input.strategy ?? MatterChargeStrategy.UNDECIDED,
      retained: input.retained ?? false,
      attachmentIds: input.attachmentIds ?? [],
      sourceReportAnalysisId: input.sourceReportAnalysisId,
    },
  });
}

export async function updateMatterCharge(
  matterId: string,
  chargeId: string,
  data: Prisma.MatterChargeUpdateInput & { attachmentIds?: string[] },
) {
  const existing = await scorpDb.matterCharge.findFirst({ where: { id: chargeId, matterId } });
  if (!existing) return null;
  if (data.attachmentIds) {
    const valid = await scorpDb.policeReportAttachment.count({
      where: { id: { in: data.attachmentIds }, matterId },
    });
    if (valid !== data.attachmentIds.length) throw new Error("invalid_attachments");
  }
  return scorpDb.matterCharge.update({
    where: { id: chargeId },
    data,
  });
}

export async function deleteMatterCharge(matterId: string, chargeId: string) {
  const existing = await scorpDb.matterCharge.findFirst({ where: { id: chargeId, matterId } });
  if (!existing) return false;
  await scorpDb.matterCharge.delete({ where: { id: chargeId } });
  return true;
}

export function chargesToSentenceLines(
  charges: Awaited<ReturnType<typeof listMatterCharges>>,
): import("@/lib/legal/seven-sentence/types").SentenceLineInput[] {
  return charges
    .filter((c) => c.prosecutionStatus !== MatterChargeProsecutionStatus.DROPPED)
    .map((c, i) => ({
      clientLineId: c.id,
      infractionId: c.infractionId,
      qty: c.qty,
      aggravantIds: [],
      attempt: false,
      complicity: false,
      lawyerPresent: false,
    }));
}