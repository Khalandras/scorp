import { createMatterCharge } from "@/lib/matters/matter-charges";
import { searchInfractions } from "@/lib/legal/seven-sentence/search";
import { resolveCorpusKey } from "@/lib/legal/legal-corpus";
import { scorpDb } from "@khalandras/db-scorp";

type AnalysisStructured = {
  charges?: { label: string; ref?: string }[];
  suggestedReferences?: string[];
};

export async function importChargesFromLatestAnalysis(matterId: string, legalCorpusKey: string | null) {
  const report = await scorpDb.policeReport.findFirst({
    where: { matterId, analysis: { published: true } },
    orderBy: { createdAt: "desc" },
    include: { analysis: true },
  });
  if (!report?.analysis) return { created: 0 };
  const structured = report.analysis.structured as AnalysisStructured;
  const corpusKey = resolveCorpusKey({ matterCorpus: legalCorpusKey });
  const labels = [
    ...(structured.charges ?? []).map((c) => ({ label: c.label, ref: c.ref })),
    ...(structured.suggestedReferences ?? []).map((ref) => ({ label: ref, ref })),
  ];
  let created = 0;
  for (const item of labels) {
    const q = item.ref ?? item.label;
    const hits = searchInfractions(q, 1, corpusKey);
    if (hits.length === 0) continue;
    await createMatterCharge(matterId, legalCorpusKey, {
      infractionId: hits[0]!.id,
      sourceReportAnalysisId: report.analysis.id,
    });
    created++;
  }
  return { created };
}