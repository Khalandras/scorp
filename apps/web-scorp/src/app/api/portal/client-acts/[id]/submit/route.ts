import { NextResponse } from "next/server";
import { clientActFailure, getClientActApiUser, saveClientAct } from "@/lib/legal-acts/client-act-service";

/** Enregistre puis remet l'acte au cabinet, en une seule écriture. */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const authResult = await getClientActApiUser();
  if ("error" in authResult) return authResult.error;
  const { id } = await ctx.params;
  const body: unknown = await request.json().catch(() => null);
  const result = await saveClientAct(authResult.userId, id, body, true);
  return "error" in result ? clientActFailure(result) : NextResponse.json(result);
}
