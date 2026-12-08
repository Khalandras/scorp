import { cookies } from "next/headers";
import { corpusCookieName, resolveCorpusKey } from "@/lib/legal/legal-corpus";
import { scorpDb } from "@khalandras/db-scorp";

export async function resolveRequestCorpusKey(
  request: Request,
  opts?: { matterId?: string | null; bodyCorpus?: string | null },
): Promise<string> {
  const url = new URL(request.url);
  const matterId = opts?.matterId ?? url.searchParams.get("matterId");
  let matterCorpus: string | null = null;
  if (matterId) {
    const matter = await scorpDb.matter.findUnique({
      where: { id: matterId },
      select: { legalCorpusKey: true },
    });
    matterCorpus = matter?.legalCorpusKey ?? null;
  }
  const cookieStore = await cookies();
  return resolveCorpusKey({
    queryCorpus: opts?.bodyCorpus ?? url.searchParams.get("corpus"),
    cookieCorpus: cookieStore.get(corpusCookieName())?.value,
    matterCorpus,
  });
}