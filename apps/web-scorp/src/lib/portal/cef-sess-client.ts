"use client";

import { SCORP_CEF_SESS_QUERY } from "@/lib/portal/scorp-cef-sess-constants";

export function readCefSessFromSessionStorage(): string | null {
  try {
    return sessionStorage.getItem(SCORP_CEF_SESS_QUERY);
  } catch {
    return null;
  }
}

/** Préserve le jeton CEF sur une navigation interne (path + query relatif). */
export function pathWithCefSess(path: string): string {
  const sess = readCefSessFromSessionStorage();
  if (!sess) return path;
  const [pathname, search = ""] = path.split("?");
  const params = new URLSearchParams(search);
  if (!params.has(SCORP_CEF_SESS_QUERY)) {
    params.set(SCORP_CEF_SESS_QUERY, sess);
  }
  const q = params.toString();
  return q ? `${pathname}?${q}` : pathname;
}