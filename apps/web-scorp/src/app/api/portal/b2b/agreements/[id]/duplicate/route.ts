import { NextResponse } from "next/server";
import { getB2bApiUser } from "@/lib/b2b/b2b-api-auth";
import { duplicateInterOrgAgreement } from "@/lib/b2b/inter-org-agreement-workflow";

export async function POST(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const { id } = await ctx.params;

  try {
    const row = await duplicateInterOrgAgreement(authResult.user, id);
    return NextResponse.json(
      { agreement: row, redirectPath: `/portal/conventions/${row.id}?reselectB=1` },
      { status: 201 },
    );
  } catch (e) {
    const code = e instanceof Error ? e.message : "error";
    const status = code === "forbidden" ? 403 : code === "not_found" ? 404 : 400;
    return NextResponse.json({ error: code }, { status });
  }
}