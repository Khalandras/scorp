import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { assertLedgerGraphApiAccess } from "@/lib/ledger/require-ledger-api";
import {
  countActiveLedgerOperators,
  touchLedgerGraphPresence,
} from "@/lib/ledger/graph-presence";

export async function POST() {
  if (!(await assertLedgerGraphApiAccess())) {
    return new NextResponse(null, { status: 404 });
  }
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return new NextResponse(null, { status: 401 });
  touchLedgerGraphPresence(userId);
  return NextResponse.json({ activeOperators: countActiveLedgerOperators() });
}

export async function GET() {
  if (!(await assertLedgerGraphApiAccess())) {
    return new NextResponse(null, { status: 404 });
  }
  return NextResponse.json({ activeOperators: countActiveLedgerOperators() });
}