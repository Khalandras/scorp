import { NextResponse } from "next/server";
import { brand } from "@/content/brand";
import { appendClearScorpAuthCookies } from "@/lib/scorp-clear-auth-cookies";

/** Efface cookies Auth.js scorp + legacy + hub apex. */
export async function GET() {
  const base =
    process.env.AUTH_URL ?? process.env.PUBLIC_SITE_URL ?? brand.siteUrl;
  const res = NextResponse.redirect(new URL("/login", base.replace(/\/$/, "")));
  appendClearScorpAuthCookies(res);
  return res;
}