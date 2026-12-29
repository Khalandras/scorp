import { NextResponse } from "next/server";
import { verifyCefHandoffCode } from "@/lib/portal/cef-handoff-code";
import { scorpAuthBaseUrl } from "@/lib/scorp-auth-base-url";
import { scorpCefLoginPageUrl } from "@/lib/portal/cef-login-redirect-url";

function safeNextPath(raw: string | null): string {
  const path = raw?.trim();
  if (path?.startsWith("/") && !path.startsWith("//") && path !== "/") {
    return path;
  }
  return "/portal";
}

/** Second GET : re-pose le cookie puis redirection vers le portail (filet CEF). */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeNextPath(url.searchParams.get("next"));

  if (!code) {
    return NextResponse.redirect(scorpCefLoginPageUrl("session"), 303);
  }

  const userId = await verifyCefHandoffCode(code);
  if (!userId) {
    return NextResponse.redirect(scorpCefLoginPageUrl("session"), 303);
  }

  const land = new URL("/api/portal/login/cef/land", scorpAuthBaseUrl());
  land.searchParams.set("code", code);
  land.searchParams.set("next", next);
  return NextResponse.redirect(land);
}