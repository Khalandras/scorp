import { NextResponse } from "next/server";
import { clientActFailure, createClientAct, getClientActApiUser } from "@/lib/legal-acts/client-act-service";

export async function POST(request: Request) {
  const authResult = await getClientActApiUser();
  if ("error" in authResult) return authResult.error;
  const body = (await request.json().catch(() => null)) as { templateKey?: unknown } | null;
  const result = await createClientAct(authResult.userId, body?.templateKey);
  if ("error" in result) return clientActFailure(result);
  return NextResponse.json(result);
}
