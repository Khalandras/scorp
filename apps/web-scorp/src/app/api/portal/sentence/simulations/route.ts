import { NextResponse } from "next/server";
import { assertMatterAccess } from "@/lib/matter-access";
import { resolveRequestCorpusKey } from "@/lib/legal/resolve-request-corpus";
import { computeSentence } from "@/lib/legal/seven-sentence/compute";
import { generateSentenceSheetExport } from "@/lib/legal/seven-sentence/generate-sheet-export";
import type { SentenceLineInput, SentenceTierId } from "@/lib/legal/seven-sentence/types";
import { SENTENCE_SCHEMA_VERSION } from "@/lib/legal/seven-sentence/types";
import { auth } from "@/auth";
import { hasMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";
import { z } from "zod";
import { revalidatePath } from "next/cache";

const lineSchema = z.object({
  clientLineId: z.string(),
  infractionId: z.string(),
  qty: z.number().int().min(1).max(99),
  aggravantIds: z.array(z.string()),
  attempt: z.boolean(),
  complicity: z.boolean(),
  lawyerPresent: z.boolean(),
  selectedTier: z.enum(["min1", "min2", "nominal", "aggravated", "maximal"]).optional(),
});

const bodySchema = z.object({
  matterId: z.string().min(1),
  lines: z.array(lineSchema),
  globalLawyer: z.boolean().optional(),
  scenarios: z
    .object({
      A: z.record(z.string(), z.enum(["min1", "min2", "nominal", "aggravated", "maximal"])).optional(),
      B: z.record(z.string(), z.enum(["min1", "min2", "nominal", "aggravated", "maximal"])).optional(),
    })
    .optional(),
  focusedScenario: z.enum(["A", "B"]).optional(),
  label: z.string().max(120).optional(),
  generateSheet: z.boolean().optional(),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const user = await scorpDb.user.findUnique({ where: { id: session.user.id } });
  if (!user || !hasMinRole(user.siteRole, SiteRole.ASSISTANT)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  const { matterId, lines, globalLawyer, scenarios, label, generateSheet } = parsed.data;
  await assertMatterAccess(user, matterId);

  const matter = await scorpDb.matter.findUnique({
    where: { id: matterId },
    select: { number: true, title: true, legalCorpusKey: true },
  });

  const corpusKey = await resolveRequestCorpusKey(request, { matterId });
  const result = computeSentence(lines as SentenceLineInput[], { globalLawyer, corpusKey });
  const inputs = {
    schemaVersion: SENTENCE_SCHEMA_VERSION,
    lines,
    globalLawyer: globalLawyer ?? false,
    scenarios: scenarios ?? { A: {}, B: {} },
    focusedScenario: parsed.data.focusedScenario ?? "A",
    label: label ?? null,
  };

  const evaluation = await scorpDb.sentenceEvaluation.create({
    data: {
      matterId,
      createdById: user.id,
      inputs,
      output: result,
      publishedToClient: false,
    },
  });

  let sheetExportId: string | undefined;
  let jpegUrl: string | undefined;
  if (generateSheet) {
    const sheet = await generateSentenceSheetExport({
      lines: lines as SentenceLineInput[],
      globalLawyer,
      matterNumber: matter?.number ?? null,
      matterTitle: matter?.title ?? null,
      evaluationId: evaluation.id,
      scenarioLabel: `Scénario ${inputs.focusedScenario}`,
      corpusKey,
      uploadedByUserId: user.id,
    });
    if (!("error" in sheet)) {
      sheetExportId = sheet.exportId;
      jpegUrl = sheet.jpegUrl;
      await scorpDb.sentenceEvaluation.update({
        where: { id: evaluation.id },
        data: {
          output: {
            ...result,
            sheetExportId,
            jpegUrl,
          },
        },
      });
    }
  }

  const output = {
    ...result,
    ...(sheetExportId ? { sheetExportId, jpegUrl } : {}),
  };

  revalidatePath(`/portal/matters/${matterId}`);
  return NextResponse.json({ evaluationId: evaluation.id, result: output, jpegUrl });
}