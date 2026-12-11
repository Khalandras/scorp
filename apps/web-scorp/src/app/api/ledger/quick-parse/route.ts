import { NextResponse } from "next/server";
import { parseQuickParseText } from "@/lib/ledger/quick-parse";
import { assertLedgerGraphApiAccess } from "@/lib/ledger/require-ledger-api";

export async function POST(request: Request) {
  if (!(await assertLedgerGraphApiAccess())) {
    return new NextResponse(null, { status: 404 });
  }
  let json: { text?: string };
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  const text = json.text?.trim() ?? "";
  if (!text) return NextResponse.json({ error: "empty" }, { status: 400 });
  const result = await parseQuickParseText(text);
  return NextResponse.json(result);
}