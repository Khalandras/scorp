import { NextResponse } from "next/server";
import { scorpAuthBaseUrl } from "@/lib/scorp-auth-base-url";
import {
  buildCefLandHopHtmlResponse,
  safeCefLandNextPath,
} from "@/lib/portal/cef-land-session-response";
import { preferScorpCefLoginFlowFromRequest } from "@/lib/scorp-cef-client";

/** Compat ancien flux : bridge → land ou hop HTML direct si CEF. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeCefLandNextPath(url.searchParams.get("next"));
  if (code && preferScorpCefLoginFlowFromRequest(request)) {
    const result = await buildCefLandHopHtmlResponse(request, code, next);
    return result.response;
  }
  const land = new URL("/api/portal/login/cef/land", scorpAuthBaseUrl());
  if (code) land.searchParams.set("code", code);
  land.searchParams.set("next", next);
  return NextResponse.redirect(land, 303);
}