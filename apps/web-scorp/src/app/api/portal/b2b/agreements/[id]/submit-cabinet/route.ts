import { NextResponse } from "next/server";
import { getB2bApiUser } from "@/lib/b2b/b2b-api-auth";
import { submitToCabinet } from "@/lib/b2b/inter-org-agreement-workflow";

export async function POST(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const { id } = await ctx.params;
  try {
    const row = await submitToCabinet(authResult.user, id);
    return NextResponse.json({ agreement: row });
  } catch (e) {
    const code = e instanceof Error ? e.message : "error";
    return NextResponse.json({ error: code }, { status: code === "forbidden" ? 403 : 409 });
  }
}