import { NextResponse } from "next/server";
import { getB2bApiUser } from "@/lib/b2b/b2b-api-auth";
import { b2bErrorResponse } from "@/lib/b2b/b2b-api-error";
import { acceptByCounterparty } from "@/lib/b2b/inter-org-agreement-workflow";

export async function POST(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const authResult = await getB2bApiUser();
  if ("error" in authResult) return authResult.error;
  const { id } = await ctx.params;
  try {
    const row = await acceptByCounterparty(authResult.user, id);
    return NextResponse.json({ agreement: row });
  } catch (e) {
    const code = e instanceof Error ? e.message : "error";
    const status =
      code === "forbidden"
        ? 403
        : code === "owner_required"
          ? 409
          : code === "invalid_status"
            ? 409
            : 400;
    return b2bErrorResponse(code, status);
  }
}