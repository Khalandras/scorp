import { getInfractionById, loadSentenceCorpus } from "@/lib/legal/seven-sentence/load-corpus";
import type {
  SentenceComputeOptions,
  SentenceComputeResult,
  SentenceLineInput,
  SentenceLineResult,
  SevenCategory,
} from "@/lib/legal/seven-sentence/types";
import { SENTENCE_SCHEMA_VERSION } from "@/lib/legal/seven-sentence/types";
import {
  applyTier,
  decisionHintForTier,
  isTierEligible,
  normalizeSelectedTier,
  tierRequiresJudge,
} from "@/lib/legal/seven-sentence/tiers";
import { sentenceToolDisclaimer } from "@/content/facade-sentence";

const DISCLAIMER = sentenceToolDisclaimer;

function applyModifers(fine: number, minutes: number, attempt: boolean, complicity: boolean): {
  fine: number;
  minutes: number;
} {
  let f = fine;
  let m = minutes;
  if (attempt) {
    f = Math.round(f * 0.5);
    m = Math.round(m * 0.5);
  }
  if (complicity) {
    f = Math.round(f * 0.5);
    m = Math.round(m * 0.5);
  }
  return { fine: f, minutes: m };
}

type LineMaxCore = {
  infractionId: string;
  article: string;
  label: string;
  category: SevenCategory;
  maxFine: number;
  maxCustodyMinutes: number;
  specials: string[];
  aggravantLabels: string[];
};

function lineMax(
  infractionId: string,
  qty: number,
  aggravantIds: string[],
  attempt: boolean,
  complicity: boolean,
  corpusKey?: string,
): LineMaxCore | null {
  const inf = getInfractionById(infractionId, corpusKey);
  if (!inf) return null;
  let fine = inf.fineBase * qty;
  let minutes = inf.custodyMinutesBase * qty;
  const aggravantLabels: string[] = [];
  const specials: string[] = [];
  if (inf.specialNote) specials.push(inf.specialNote);
  for (const agId of aggravantIds) {
    const ag = inf.aggravants.find((a) => a.id === agId);
    if (!ag) continue;
    aggravantLabels.push(ag.label);
    fine += ag.fineExtra * qty;
    minutes += ag.custodyMinutesExtra * qty;
    if (ag.specialNote) specials.push(ag.specialNote);
  }
  const mod = applyModifers(fine, minutes, attempt, complicity);
  return {
    infractionId: inf.id,
    article: inf.article,
    label: inf.label,
    category: inf.category as SevenCategory,
    maxFine: mod.fine,
    maxCustodyMinutes: mod.minutes,
    specials,
    aggravantLabels,
  };
}

export function computeSentence(
  lines: SentenceLineInput[],
  options: SentenceComputeOptions = {},
): SentenceComputeResult {
  const corpusKey = options.corpusKey;
  const { version } = loadSentenceCorpus(corpusKey);
  const globalLawyer = options.globalLawyer === true;

  const results: SentenceLineResult[] = [];
  const allSpecials = new Set<string>();
  let maxFine = 0;
  let maxCustodyMinutes = 0;
  let retainedFineBeforeLawyer = 0;
  let retainedCustodyMinutesBeforeLawyer = 0;
  let hasCrime = false;
  let hasDelitMineur = false;
  let hasDelitMajeur = false;

  for (const line of lines) {
    const base = lineMax(
      line.infractionId,
      Math.max(1, line.qty),
      line.aggravantIds,
      line.attempt,
      line.complicity,
      corpusKey,
    );
    if (!base) continue;
    if (base.category === "Crime") hasCrime = true;
    if (base.category === "Délit mineur") hasDelitMineur = true;
    if (base.category === "Délit majeur") hasDelitMajeur = true;
    maxFine += base.maxFine;
    maxCustodyMinutes += base.maxCustodyMinutes;
    base.specials.forEach((s) => allSpecials.add(s));

    const selectedTier = normalizeSelectedTier(line.selectedTier);
    const tierEl = isTierEligible(selectedTier, { globalLawyer });
    const retained = applyTier(base.maxFine, base.maxCustodyMinutes, selectedTier);
    const useRetained = tierEl.eligible ? retained : applyTier(base.maxFine, base.maxCustodyMinutes, "nominal");

    const lineRetainedFine = useRetained.fine;
    const lineRetainedMinutes = useRetained.minutes;

    retainedFineBeforeLawyer += lineRetainedFine;
    retainedCustodyMinutesBeforeLawyer += lineRetainedMinutes;

    results.push({
      ...base,
      clientLineId: line.clientLineId,
      qty: Math.max(1, line.qty),
      selectedTier,
      retainedFine: lineRetainedFine,
      retainedCustodyMinutes: lineRetainedMinutes,
      tierEligible: tierEl.eligible,
      tierIneligibleReason: tierEl.ineligibleReason,
      decisionHint: decisionHintForTier(selectedTier),
    });
  }

  const judgeRequired = tierRequiresJudge({ hasCrime, hasDelitMajeur, maxFine });

  let retainedFine = retainedFineBeforeLawyer;
  let retainedCustodyMinutes = retainedCustodyMinutesBeforeLawyer;
  if (globalLawyer) {
    retainedFine = Math.round(retainedFineBeforeLawyer * 0.9);
    retainedCustodyMinutes = Math.round(retainedCustodyMinutesBeforeLawyer * 0.9);
  }

  return {
    schemaVersion: SENTENCE_SCHEMA_VERSION,
    computeMode: "per_line",
    lines: results,
    retainedFine,
    retainedCustodyMinutes,
    maxFine,
    maxCustodyMinutes,
    flags: {
      judgeRequired,
      prosecutorConsultation: hasDelitMajeur || hasCrime,
    },
    specials: [...allSpecials],
    corpusVersion: version,
    disclaimer: DISCLAIMER,
  };
}

/** Calcule deux scénarios A/B (paliers par ligne) pour comparaison Δ. */
export function computeScenarioPair(
  lines: SentenceLineInput[],
  lineTiersA: Record<string, SentenceLineInput["selectedTier"]>,
  lineTiersB: Record<string, SentenceLineInput["selectedTier"]>,
  options: SentenceComputeOptions = {},
): { a: SentenceComputeResult; b: SentenceComputeResult } {
  const withTiers = (tiers: Record<string, SentenceLineInput["selectedTier"]>) =>
    lines.map((l) => ({
      ...l,
      selectedTier: normalizeSelectedTier(tiers[l.clientLineId] ?? l.selectedTier),
    }));
  return {
    a: computeSentence(withTiers(lineTiersA), options),
    b: computeSentence(withTiers(lineTiersB), options),
  };
}