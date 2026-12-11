import { NextResponse } from "next/server";
import { buildLedgerGraph } from "@/lib/ledger/build-graph";
import type { LedgerNodeKind } from "@/lib/ledger/ledger-graph";
import { countActiveLedgerOperators } from "@/lib/ledger/graph-presence";
import { assertLedgerGraphApiAccess } from "@/lib/ledger/require-ledger-api";

const kinds = new Set<LedgerNodeKind>(["person", "vehicle", "group", "place", "matter"]);

export async function GET(request: Request) {
  if (!(await assertLedgerGraphApiAccess())) {
    return new NextResponse(null, { status: 404 });
  }

  const url = new URL(request.url);
  const focus = url.searchParams.get("focus") ?? undefined;
  const typeParam = url.searchParams.get("type") ?? url.searchParams.get("focusKind");
  const focusKind =
    typeParam && kinds.has(typeParam as LedgerNodeKind) ? (typeParam as LedgerNodeKind) : undefined;
  const depth = Number(url.searchParams.get("depth")) || undefined;
  const q = url.searchParams.get("q") ?? undefined;
  const matterId = url.searchParams.get("matterId") ?? undefined;
  const organizationId = url.searchParams.get("organizationId") ?? undefined;
  const sinceRaw = url.searchParams.get("since");
  const since =
    sinceRaw === "24h" || sinceRaw === "7d" || sinceRaw === "all" ? sinceRaw : undefined;

  const graph = await buildLedgerGraph({
    focusId: focus,
    focusKind: focusKind,
    depth,
    q,
    matterId,
    organizationId,
    since,
  });

  return NextResponse.json(
    { ...graph, activeOperators: countActiveLedgerOperators() },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}