import { NextResponse } from "next/server";
import {
  SCORP_CEF_HANDOFF_QUERY,
  SCORP_CEF_SESS_QUERY,
} from "@/lib/portal/scorp-cef-sess-constants";
import { buildCefLandHopHtmlResponse } from "@/lib/portal/cef-land-session-response";
import { scorpSessionJwtFromCefHandoff } from "@/lib/portal/scorp-cef-handoff-resolve";
import { scorpCefLoginPageUrl } from "@/lib/portal/cef-login-redirect-url";
import { preferScorpCefLoginFlowFromRequest } from "@/lib/scorp-cef-client";

/** Compat ancien bridge client : JSON scorp_sess ou hop HTML. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const code =
    String(form?.get(SCORP_CEF_HANDOFF_QUERY) ?? form?.get("code") ?? "").trim() ||
    new URL(request.url).searchParams.get(SCORP_CEF_HANDOFF_QUERY)?.trim() ||
    null;

  if (!code) {
    return NextResponse.redirect(scorpCefLoginPageUrl("session", { hint: "rej:finish" }), 303);
  }

  if (preferScorpCefLoginFlowFromRequest(request)) {
    const hop = await buildCefLandHopHtmlResponse(request, code, "/portal");
    return hop.response;
  }

  const jwt = await scorpSessionJwtFromCefHandoff(code, request);
  if (!jwt) {
    return NextResponse.json({ error: "invalid_handoff" }, { status: 401 });
  }

  return NextResponse.json(
    { [SCORP_CEF_SESS_QUERY]: jwt, ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}