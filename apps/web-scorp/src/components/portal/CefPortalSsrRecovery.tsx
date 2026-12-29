"use client";

import { useEffect, useState } from "react";
import { SCORP_CEF_SESS_QUERY } from "@/lib/portal/scorp-cef-sess-constants";
import Link from "next/link";
import { PortalCefPaintFallbackLink } from "@/components/portal/PortalCefPaintFallbackLink";

const WINDOW_NAME_PREFIX = "scorp_sess:";
const SSR_RETRY_FLAG = "scorp_portal_ssr_retried";

function readStoredToken(): string | null {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get(SCORP_CEF_SESS_QUERY)?.trim();
    if (fromUrl) return fromUrl;
  } catch {
    /* ignore */
  }
  try {
    const raw = sessionStorage.getItem(SCORP_CEF_SESS_QUERY)?.trim();
    if (raw) return raw;
  } catch {
    /* ignore */
  }
  try {
    const name = window.name;
    if (name.startsWith(WINDOW_NAME_PREFIX)) {
      const t = name.slice(WINDOW_NAME_PREFIX.length).trim();
      if (t) return t;
    }
  } catch {
    /* ignore */
  }
  return null;
}

/**
 * SSR portail sans cookie : reprise via sessionStorage / window.name avant le login CEF.
 */
export function CefPortalSsrRecovery() {
  const [phase, setPhase] = useState<"boot" | "retry" | "login">("boot");

  useEffect(() => {
    const token = readStoredToken();
    if (!token) {
      setPhase("login");
      return;
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get(SCORP_CEF_SESS_QUERY) === token) {
      if (sessionStorage.getItem(SSR_RETRY_FLAG) === "1") {
        sessionStorage.removeItem(SSR_RETRY_FLAG);
        setPhase("login");
        return;
      }
      sessionStorage.setItem(SSR_RETRY_FLAG, "1");
      setPhase("retry");
      window.location.reload();
      return;
    }
    sessionStorage.removeItem(SSR_RETRY_FLAG);
    params.set(SCORP_CEF_SESS_QUERY, token);
    const target = `${window.location.pathname}?${params.toString()}`;
    window.location.replace(target);
  }, []);

  if (phase === "boot" || phase === "retry") {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center px-6 text-center text-sm"
        style={{ background: "#030405", color: "#9a958c" }}
      >
        <p className="text-[#e8e4dc]">Reprise session tablette…</p>
        <p className="mt-2 font-mono text-xs">Ne ferme pas la tablette.</p>
        <PortalCefPaintFallbackLink />
      </div>
    );
  }

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center px-6 text-center text-sm"
      style={{ background: "#030405", color: "#9a958c" }}
    >
      <p className="text-[#e8e4dc]">Session introuvable sur cette tablette.</p>
      <p className="mt-2 max-w-sm">Connecte-toi une fois, le jeton restera dans l’URL du portail.</p>
      <Link href="/login/cef" className="mt-6 text-[#c9a962] underline-offset-2 hover:underline">
        Connexion tablette
      </Link>
      <PortalCefPaintFallbackLink />
    </div>
  );
}