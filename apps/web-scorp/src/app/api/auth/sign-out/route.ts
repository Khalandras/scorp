import { NextResponse } from "next/server";
import { brand } from "@/content/brand";
import { appendClearScorpAuthCookies } from "@/lib/scorp-clear-auth-cookies";

/** Déconnexion complète (cookies host + apex) puis retour vitrine ou login. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = url.searchParams.get("next");
  const base = (process.env.AUTH_URL ?? process.env.PUBLIC_SITE_URL ?? brand.siteUrl).replace(
    /\/$/,
    "",
  );
  const target =
    next?.startsWith("/") && !next.startsWith("//")
      ? new URL(next, base)
      : new URL("/", base);
  const res = NextResponse.redirect(target);
  appendClearScorpAuthCookies(res);
  return res;
}