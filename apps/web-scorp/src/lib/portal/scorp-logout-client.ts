"use client";

import { getCsrfToken, getSession, signOut } from "next-auth/react";
import { isScorpCefBrowser } from "@/lib/scorp-cef-client";
import { SCORP_CEF_SESS_QUERY } from "@/lib/portal/scorp-cef-sess-constants";
import { PORTAL_RECENTS_KEY } from "@/lib/portal/portal-recents";
import { SCORP_LOGOUT_AT_KEY } from "@/lib/portal/scorp-logout-constants";
import { readCefSessFromSessionStorage } from "@/lib/portal/cef-sess-client";
import { clearScorpCefClientCookies } from "@/lib/portal/scorp-cef-client-cookie-clear";

const SESSION_KEYS = [SCORP_CEF_SESS_QUERY, PORTAL_RECENTS_KEY, "portal_nav_collapsed"];

const RESET_FETCH_MS_DESKTOP = 800;
const RESET_FETCH_MS_CEF = 1500;

function clearCarriedSessionStorage() {
  try {
    for (const key of SESSION_KEYS) {
      sessionStorage.removeItem(key);
    }
    localStorage.removeItem(SCORP_CEF_SESS_QUERY);
  } catch {
    /* ignore */
  }
}

function markLogoutPending() {
  try {
    sessionStorage.setItem(SCORP_LOGOUT_AT_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
}

async function fetchWithTimeout(url: string, init: RequestInit, ms: number): Promise<Response | undefined> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch {
    return undefined;
  } finally {
    window.clearTimeout(timer);
  }
}

async function postServerLogout(carriedSess: string | null): Promise<boolean> {
  const body = carriedSess ? JSON.stringify({ scorp_sess: carriedSess }) : undefined;
  const ms = isScorpCefBrowser() ? RESET_FETCH_MS_CEF : RESET_FETCH_MS_DESKTOP;
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetchWithTimeout(
      "/api/auth/logout",
      {
        method: "POST",
        credentials: "include",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body,
      },
      ms,
    );
    if (res?.ok === true || res?.status === 204) return true;
  }
  return false;
}

async function fetchResetSessionCookies(): Promise<void> {
  const ms = isScorpCefBrowser() ? RESET_FETCH_MS_CEF : RESET_FETCH_MS_DESKTOP;
  for (let i = 0; i < 3; i++) {
    await fetchWithTimeout("/api/auth/reset-session?logged_out=1", {
      credentials: "include",
      redirect: "manual",
    }, ms);
  }
}

async function ensureClientSignedOut() {
  const csrfToken = await getCsrfToken().catch(() => undefined);
  await signOut({ redirect: false, ...(csrfToken ? { csrfToken } : {}) }).catch(() => undefined);
  const session = await getSession().catch(() => null);
  if (session?.user) {
    const retryCsrf = await getCsrfToken().catch(() => undefined);
    await signOut({ redirect: false, ...(retryCsrf ? { csrfToken: retryCsrf } : {}) }).catch(() => undefined);
  }
}

async function runLogoutPipeline(destination: `/${string}`) {
  const carriedSess = readCefSessFromSessionStorage();
  markLogoutPending();

  await postServerLogout(carriedSess);
  await fetchResetSessionCookies();
  clearCarriedSessionStorage();
  await ensureClientSignedOut();

  window.location.replace(destination);
}

/** Déconnexion cookie Auth.js + jeton CEF (tablette). */
export async function performScorpLogout() {
  await runLogoutPipeline("/?logged_out=1");
}

/** Efface les cookies de session puis login (sans écran blanc API seul en CEF si possible). */
export async function performScorpResetSession() {
  const loginNext = isScorpCefBrowser()
    ? "/login?logged_out=1&tablet=1&clean=1"
    : "/login?logged_out=1";
  if (isScorpCefBrowser()) {
    clearCarriedSessionStorage();
    clearScorpCefClientCookies();
    markLogoutPending();
    await postServerLogout(readCefSessFromSessionStorage());
    await fetchResetSessionCookies();
    const url = `/api/auth/reset-session?logged_out=1&next=${encodeURIComponent(loginNext)}`;
    window.location.assign(url);
    return;
  }
  await runLogoutPipeline(loginNext);
}