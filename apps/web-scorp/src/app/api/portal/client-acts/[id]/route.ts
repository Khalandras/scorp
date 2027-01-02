import { NextResponse } from "next/server";
import {
  clientActFailure,
  deleteClientAct,
  getClientActApiUser,
  saveClientAct,
} from "@/lib/legal-acts/client-act-service";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, ctx: Ctx) {
  const authResult = await getClientActApiUser();
  if ("error" in authResult) return authResult.error;
  const { id } = await ctx.params;
  const body: unknown = await request.json().catch(() => null);
  const result = await saveClientAct(authResult.userId, id, body, false);
  return "error" in result ? clientActFailure(result) : NextResponse.json(result);
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const authResult = await getClientActApiUser();
  if ("error" in authResult) return authResult.error;
  const { id } = await ctx.params;
  const result = await deleteClientAct(authResult.userId, id);
  return "error" in result ? clientActFailure(result) : NextResponse.json(result);
}
