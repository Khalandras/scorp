import { randomUUID } from "node:crypto";
import { computeSentence } from "@/lib/legal/seven-sentence/compute";
import { htmlToSentenceSheetJpeg } from "@/lib/legal/seven-sentence/raster-sheet";
import { renderSentenceSheetHtml } from "@/lib/legal/seven-sentence/render-sentence-sheet-html";
import {
  publicSentenceSheetUrl,
  sentenceEvaluationSheetRelativePath,
  sentenceSheetRelativePath,
} from "@/lib/legal/seven-sentence/sentence-sheet-storage";
import type { SentenceLineInput } from "@/lib/legal/seven-sentence/types";
import { saveScorpBinaryAtKey } from "@/lib/storage/scorp-storage";

export type GenerateSheetExportInput = {
  lines: SentenceLineInput[];
  globalLawyer?: boolean;
  scenarioLabel?: string;
  matterNumber?: string | null;
  matterTitle?: string | null;
  evaluationId?: string;
  corpusKey?: string;
};

export async function generateSentenceSheetExport(
  input: GenerateSheetExportInput,
): Promise<{ exportId: string; jpegUrl: string } | { error: "raster_failed" }> {
  const result = computeSentence(input.lines, {
    globalLawyer: input.globalLawyer,
    corpusKey: input.corpusKey,
  });
  const html = renderSentenceSheetHtml({
    result,
    scenarioLabel: input.scenarioLabel,
    matterNumber: input.matterNumber,
    matterTitle: input.matterTitle,
  });
  const jpeg = await htmlToSentenceSheetJpeg(html);
  if (!jpeg) return { error: "raster_failed" };

  const exportId = input.evaluationId ?? randomUUID();
  const relative = input.evaluationId
    ? sentenceEvaluationSheetRelativePath(exportId)
    : sentenceSheetRelativePath(exportId);
  await saveScorpBinaryAtKey(relative, "image/jpeg", jpeg);

  return {
    exportId,
    jpegUrl: publicSentenceSheetUrl(exportId),
  };
}