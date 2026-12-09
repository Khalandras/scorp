import { MatterChargeProsecutionStatus, MatterChargeStrategy } from "@khalandras/db-scorp";
import { computeSentence } from "@/lib/legal/seven-sentence/compute";
import { resolveCorpusKey } from "@/lib/legal/legal-corpus";
import type { SentenceComputeResult } from "@/lib/legal/seven-sentence/types";
import { chargesToSentenceLines, listMatterCharges } from "@/lib/matters/matter-charges";

export type MatterChargeScenarioTotals = {
  retainedFine: number;
  retainedCustodyMinutes: number;
  maxFine: number;
  maxCustodyMinutes: number;
  lineCount: number;
};

export type MatterChargeScenarios = {
  plea: MatterChargeScenarioTotals | null;
  trial: MatterChargeScenarioTotals | null;
  delta: {
    retainedFine: number;
    retainedCustodyMinutes: number;
  } | null;
};

function totalsFromResult(result: SentenceComputeResult | null): MatterChargeScenarioTotals | null {
  if (!result || result.lines.length === 0) return null;
  return {
    retainedFine: result.retainedFine,
    retainedCustodyMinutes: result.retainedCustodyMinutes,
    maxFine: result.maxFine,
    maxCustodyMinutes: result.maxCustodyMinutes,
    lineCount: result.lines.length,
  };
}

function eligibleCharges(
  charges: Awaited<ReturnType<typeof listMatterCharges>>,
  strategy: MatterChargeStrategy,
) {
  return charges.filter(
    (c) =>
      c.retained &&
      c.prosecutionStatus !== MatterChargeProsecutionStatus.DROPPED &&
      c.strategy === strategy,
  );
}

export async function computeMatterChargeScenarios(
  matterId: string,
  matterCorpusKey: string | null,
): Promise<MatterChargeScenarios> {
  const corpusKey = resolveCorpusKey({ matterCorpus: matterCorpusKey });
  const charges = await listMatterCharges(matterId);
  const pleaLines = chargesToSentenceLines(eligibleCharges(charges, MatterChargeStrategy.PLEA));
  const trialLines = chargesToSentenceLines(eligibleCharges(charges, MatterChargeStrategy.TRIAL));
  const pleaResult = pleaLines.length > 0 ? computeSentence(pleaLines, { corpusKey }) : null;
  const trialResult = trialLines.length > 0 ? computeSentence(trialLines, { corpusKey }) : null;
  const plea = totalsFromResult(pleaResult);
  const trial = totalsFromResult(trialResult);
  let delta: MatterChargeScenarios["delta"] = null;
  if (plea && trial) {
    delta = {
      retainedFine: trial.retainedFine - plea.retainedFine,
      retainedCustodyMinutes: trial.retainedCustodyMinutes - plea.retainedCustodyMinutes,
    };
  }
  return { plea, trial, delta };
}