import { NextResponse } from "next/server";

/** Après POST formulaire : 303 pour que le client suive en GET (évite 405 sur complete). */
export function redirectAfterCefLoginPost(url: URL | string, status = 303): NextResponse {
  return NextResponse.redirect(url, status);
}