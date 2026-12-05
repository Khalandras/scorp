import { NextResponse } from "next/server";
import { getB2bApiUser } from "@/lib/b2b/b2b-api-auth";
import { rejectByCounterparty } from "@/lib/b2b/inter-org-agreement-workflow";

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const { id } = await ctx.params;
  let note: string | undefined;
  try {
    const body = await request.json();
    note = typeof body.note === "string" ? body.note : undefined;
  } catch {
    note = undefined;
  }
  try {
    const row = await rejectByCounterparty(authResult.user, id, note);
    return NextResponse.json({ agreement: row });
  } catch (e) {
    const code = e instanceof Error ? e.message : "error";
    const status = code === "forbidden" ? 403 : 409;
    return NextResponse.json({ error: code }, { status });
  }
}