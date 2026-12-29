import { NextResponse } from "next/server";
import { scorpAuthBaseUrl } from "@/lib/scorp-auth-base-url";
import { safeCefLandNextPath } from "@/lib/portal/cef-land-session-response";

/** Alias historique : redirect permanent vers land. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const land = new URL("/api/portal/login/cef/land", scorpAuthBaseUrl());
  const code = url.searchParams.get("code");
  if (code) land.searchParams.set("code", code);
  const next = safeCefLandNextPath(
    url.searchParams.get("next") ?? url.searchParams.get("callbackUrl"),
  );
  land.searchParams.set("next", next);
  return NextResponse.redirect(land, 308);
}