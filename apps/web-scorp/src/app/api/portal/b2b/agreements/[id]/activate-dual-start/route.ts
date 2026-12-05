import { NextResponse } from "next/server";
import { getB2bApiUser } from "@/lib/b2b/b2b-api-auth";
import { activateCoPresentDualStart } from "@/lib/b2b/inter-org-agreement-workflow";

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const { id } = await ctx.params;
  let body: { coPresentNote?: string } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  try {
    const row = await activateCoPresentDualStart(authResult.user, id, body.coPresentNote);
    return NextResponse.json({ agreement: row });
  } catch (e) {
    const code = e instanceof Error ? e.message : "error";
    const status = code === "forbidden" ? 403 : 400;
    return NextResponse.json({ error: code }, { status });
  }
}