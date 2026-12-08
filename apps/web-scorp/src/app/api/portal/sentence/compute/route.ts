import { NextResponse } from "next/server";
import { resolveRequestCorpusKey } from "@/lib/legal/resolve-request-corpus";
import { computeSentence } from "@/lib/legal/seven-sentence/compute";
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
  lines: z.array(lineSchema),
  globalLawyer: z.boolean().optional(),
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
  const corpusKey = await resolveRequestCorpusKey(request);
  const result = computeSentence(parsed.data.lines as SentenceLineInput[], {
    globalLawyer: parsed.data.globalLawyer,
    corpusKey,
  });
  return NextResponse.json({ result });
}