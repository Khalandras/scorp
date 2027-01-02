import { NextResponse } from "next/server";
import { clearClientActAlerts } from "@/lib/legal-acts/client-act-alerts";
import { getClientActApiUser } from "@/lib/legal-acts/client-act-service";

export async function POST(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const authResult = await getClientActApiUser();
  if ("error" in authResult) return authResult.error;
  const { id } = await ctx.params;
  await clearClientActAlerts(authResult.userId, id);
  return NextResponse.json({ ok: true });
}
