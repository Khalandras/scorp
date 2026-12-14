import { NextResponse } from "next/server";
import { assertMatterAccess } from "@/lib/matter-access";
import { resolveRequestCorpusKey } from "@/lib/legal/resolve-request-corpus";
import { generateSentenceSheetExport } from "@/lib/legal/seven-sentence/generate-sheet-export";
import type { SentenceLineInput } from "@/lib/legal/seven-sentence/types";
import { auth } from "@/auth";
import { hasMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";
import { z } from "zod";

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
  lines: z.array(lineSchema).min(1),
  globalLawyer: z.boolean().optional(),
  scenarioLabel: z.string().max(80).optional(),
  matterId: z.string().optional(),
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

  let matterNumber: string | null = null;
  let matterTitle: string | null = null;
  let matterId: string | undefined;
  if (parsed.data.matterId) {
    matterId = parsed.data.matterId;
    await assertMatterAccess(user, matterId);
    const matter = await scorpDb.matter.findUnique({
      where: { id: matterId },
      select: { number: true, title: true },
    });
    matterNumber = matter?.number ?? null;
    matterTitle = matter?.title ?? null;
  }

  const corpusKey = await resolveRequestCorpusKey(request, { matterId });

  const out = await generateSentenceSheetExport({
    lines: parsed.data.lines as SentenceLineInput[],
    globalLawyer: parsed.data.globalLawyer,
    scenarioLabel: parsed.data.scenarioLabel,
    matterNumber,
    matterTitle,
    corpusKey,
    uploadedByUserId: user.id,
  });

  if ("error" in out) {
    return NextResponse.json({ error: out.error }, { status: 503 });
  }

  return NextResponse.json(out);
}