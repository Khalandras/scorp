import { NextResponse } from "next/server";
import { getB2bApiUser } from "@/lib/b2b/b2b-api-auth";
import { confirmCoPresentPartyB } from "@/lib/b2b/inter-org-agreement-workflow";
import { regenerateB2bDeliverables } from "@/lib/b2b/regenerate-b2b-deliverables";

export async function POST(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const { id } = await ctx.params;
  try {
    const row = await confirmCoPresentPartyB(authResult.user, id);
    if (row.status === "ACTIVE") {
      await regenerateB2bDeliverables(row).catch(() => undefined);
    }
    return NextResponse.json({ agreement: row });
  } catch (e) {
    const code = e instanceof Error ? e.message : "error";
    const status = code === "forbidden" ? 403 : 400;
    return NextResponse.json({ error: code }, { status });
  }
}