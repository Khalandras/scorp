import { NextResponse } from "next/server";
import { searchArticles } from "@/lib/legal/legal-search";
import { resolveCorpusKey } from "@/lib/legal/legal-corpus";

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 40;
const hits = new Map<string, { count: number; reset: number }>();

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return "anon";
}

function rateLimit(key: string): boolean {
  const now = Date.now();
  const row = hits.get(key);
  if (!row || now > row.reset) {
    hits.set(key, { count: 1, reset: now + WINDOW_MS });
    return true;
  }
  if (row.count >= MAX_PER_WINDOW) return false;
  row.count += 1;
  return true;
}

export async function GET(request: Request) {
  const key = clientKey(request);
  if (!rateLimit(key)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const corpusKey = resolveCorpusKey({ queryCorpus: url.searchParams.get("corpus") });
  if (q.length < 2) {
    return NextResponse.json({ hits: [] });
  }

  const result = await searchArticles({ q, scope: "all", corpusKey, limit: 12 });
  return NextResponse.json({ hits: result.hits });
}