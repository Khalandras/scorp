import { NextResponse } from "next/server";
import { brand } from "@/content/brand";
import { appendClearScorpAuthCookies } from "@/lib/scorp-clear-auth-cookies";

/** Efface cookies Auth.js scorp + legacy + hub apex. */
export async function GET(request: Request) {
  const base =
    process.env.AUTH_URL ?? process.env.PUBLIC_SITE_URL ?? brand.siteUrl;
  const root = base.replace(/\/$/, "");
  const url = new URL(request.url);
  const err = url.searchParams.get("error");
  const login =
    err === "session_invalid" || err === "acces_refuse"
      ? new URL(`/login?error=${err}`, root)
      : new URL("/login", root);
  const res = NextResponse.redirect(login);
  appendClearScorpAuthCookies(res);
  return res;
}