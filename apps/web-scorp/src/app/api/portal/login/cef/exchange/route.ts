import { NextResponse } from "next/server";
import {
  SCORP_CEF_HANDOFF_QUERY,
  SCORP_CEF_SESS_QUERY,
} from "@/lib/portal/scorp-cef-sess-constants";
import { scorpSessionJwtFromCefHandoff } from "@/lib/portal/scorp-cef-handoff-resolve";

/** Échange cef_handoff → scorp_sess pour le bridge client (NUI sans longue URL). */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get(SCORP_CEF_HANDOFF_QUERY)?.trim();
  if (!code) {
    return NextResponse.json({ error: "missing_handoff" }, { status: 400 });
  }

  const jwt = await scorpSessionJwtFromCefHandoff(code, request);
  if (!jwt) {
    return NextResponse.json({ error: "invalid_handoff" }, { status: 401 });
  }

  return NextResponse.json(
    { [SCORP_CEF_SESS_QUERY]: jwt },
    { headers: { "Cache-Control": "no-store" } },
  );
}