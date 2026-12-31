import type { ProcedureActParams } from "@/lib/legal-acts/legal-act-expand";
import { buildLegalBasisHtml } from "@/lib/legal-acts/resolve-legal-articles";
import { defaultCorpusKey } from "@/lib/legal/legal-corpus-shared";

export function buildLegalBasisBlock(templateKey: string, params: ProcedureActParams): string {
  return buildLegalBasisHtml({
    corpusKey: params.legalCorpusKey ?? defaultCorpusKey(),
    actKey: templateKey,
    activeModules: params.modules ?? {},
  });
}