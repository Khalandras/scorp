"use client";

import { useEffect } from "react";

import {
  SCORP_CEF_ENTRY_PREFIX,
  SCORP_CEF_HANDOFF_QUERY,
  SCORP_CEF_SESS_HEADER,
  SCORP_CEF_SESS_QUERY,
} from "@/lib/portal/scorp-cef-sess-constants";
import { cefHandoffFromPathname } from "@/lib/portal/scorp-cef-handoff-resolve";
import {
  clearScorpLogoutSuppress,
  isScorpLogoutSuppressActive,
} from "@/lib/portal/scorp-logout-constants";

const STORAGE_KEY = SCORP_CEF_SESS_QUERY;
const WINDOW_NAME_PREFIX = "scorp_sess:";
const FETCH_PATCH_KEY = "__scorpCefFetchPatchCount";
const SSR_RETRY_FLAG = "scorp_portal_ssr_retried";

function pathNeedsCefSess(pathname: string): boolean {
  return (
    pathname.startsWith("/portal") ||
    pathname.startsWith("/ledger") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/api/portal") ||
    pathname.startsWith("/api/ledger")
  );
}

function readTokenFromWindowName(): string | null {
  try {
    const name = window.name;
    if (!name.startsWith(WINDOW_NAME_PREFIX)) return null;
    const t = name.slice(WINDOW_NAME_PREFIX.length).trim();
    return t || null;
  } catch {
    return null;
  }
}

function writeTokenToWindowName(token: string) {
  try {
    if (token.length > 4000) return;
    window.name = `${WINDOW_NAME_PREFIX}${token}`;
  } catch {
    /* ignore */
  }
}

function stripQueryKeys(keys: string[]) {
  const params = new URLSearchParams(window.location.search);
  let changed = false;
  for (const key of keys) {
    if (params.has(key)) {
      params.delete(key);
      changed = true;
    }
  }
  if (!changed) return;
  const clean = `${window.location.pathname}${params.toString() ? `?${params}` : ""}`;
  window.history.replaceState(null, "", clean);
}

/** Garde scorp_sess dans l’URL pour que le SSR survive au reload CEF sans cookie. */
function syncSessToUrl(token: string) {
  if (!token.trim()) return;
  const params = new URLSearchParams(window.location.search);
  if (params.get(STORAGE_KEY) === token) return;
  params.set(STORAGE_KEY, token);
  const next = `${window.location.pathname}?${params.toString()}`;
  window.history.replaceState(null, "", next);
}

function stripHandoffFromUrl() {
  stripQueryKeys([SCORP_CEF_HANDOFF_QUERY]);
}

function stripCefEntryPathFromUrl(token: string | null) {
  if (!window.location.pathname.startsWith(`${SCORP_CEF_ENTRY_PREFIX}/`)) return;
  const params = new URLSearchParams(window.location.search);
  if (token && !params.has(STORAGE_KEY)) {
    params.set(STORAGE_KEY, token);
  }
  const q = params.toString();
  window.history.replaceState(null, "", q ? `/portal?${q}` : "/portal");
}

/** Propage le jeton session CEF (URL / sessionStorage) sur liens, fetch et formulaires. */
export function CefPortalSessionBridge() {
  useEffect(() => {
    let cancelled = false;

    const run = async () => {
    const params = new URLSearchParams(window.location.search);
    let tokenFromUrl = params.get(STORAGE_KEY);
    const handoffFromPath = cefHandoffFromPathname(window.location.pathname);
    const handoffFromUrl = params.get(SCORP_CEF_HANDOFF_QUERY) || handoffFromPath;
    const logoutSuppress = isScorpLogoutSuppressActive();

    if (!tokenFromUrl && handoffFromUrl && !logoutSuppress) {
      try {
        const exUrl = new URL("/api/portal/login/cef/exchange", window.location.origin);
        exUrl.searchParams.set(SCORP_CEF_HANDOFF_QUERY, handoffFromUrl);
        const ex = await fetch(exUrl.toString(), { credentials: "same-origin" });
        if (ex.ok) {
          const body = (await ex.json()) as Record<string, string>;
          const exchanged = body[STORAGE_KEY]?.trim();
          if (exchanged) tokenFromUrl = exchanged;
        }
      } catch {
        /* ignore */
      }
      stripHandoffFromUrl();
      stripCefEntryPathFromUrl(tokenFromUrl);
    }

    if (tokenFromUrl && logoutSuppress) {
      try {
        sessionStorage.removeItem(STORAGE_KEY);
      } catch {
        /* ignore */
      }
      stripQueryKeys([STORAGE_KEY]);
      tokenFromUrl = null;
    } else if (tokenFromUrl) {
      try {
        sessionStorage.setItem(STORAGE_KEY, tokenFromUrl);
      } catch {
        /* ignore */
      }
      writeTokenToWindowName(tokenFromUrl);
      clearScorpLogoutSuppress();
      syncSessToUrl(tokenFromUrl);
    }

    let token = tokenFromUrl;
    if (!token) {
      try {
        token = sessionStorage.getItem(STORAGE_KEY);
      } catch {
        token = null;
      }
    }
    if (!token) token = readTokenFromWindowName();
    if (logoutSuppress && token) {
      try {
        sessionStorage.removeItem(STORAGE_KEY);
      } catch {
        /* ignore */
      }
      token = null;
    }

    if (!token || cancelled) return;

    try {
      sessionStorage.removeItem(SSR_RETRY_FLAG);
    } catch {
      /* ignore */
    }

    syncSessToUrl(token);

    const appendToken = (url: URL) => {
      if (url.origin !== window.location.origin) return;
      if (!pathNeedsCefSess(url.pathname)) return;
      if (!url.searchParams.has(STORAGE_KEY)) {
        url.searchParams.set(STORAGE_KEY, token!);
      }
    };

    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement | null)?.closest("a");
      if (!anchor?.href) return;
      try {
        const url = new URL(anchor.href);
        appendToken(url);
        if (url.search !== new URL(anchor.href).search) {
          anchor.href = url.toString();
        }
      } catch {
        /* ignore */
      }
    };

    const onSubmit = (event: Event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      if (form.querySelector(`input[name="${STORAGE_KEY}"]`)) return;
      const hidden = document.createElement("input");
      hidden.type = "hidden";
      hidden.name = STORAGE_KEY;
      hidden.value = token!;
      form.appendChild(hidden);
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);

    const win = window as Window & { [FETCH_PATCH_KEY]?: number };
    win[FETCH_PATCH_KEY] = (win[FETCH_PATCH_KEY] ?? 0) + 1;
    const originalFetch = window.fetch.bind(window);
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      try {
        const raw =
          typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        const url = new URL(raw, window.location.origin);
        appendToken(url);
        const needsHeader =
          pathNeedsCefSess(url.pathname) &&
          (url.pathname.startsWith("/api/portal") || url.pathname.startsWith("/api/ledger"));
        const nextInit: RequestInit = { ...init };
        if (needsHeader) {
          const headers = new Headers(init?.headers ?? {});
          if (!headers.has(SCORP_CEF_SESS_HEADER)) {
            headers.set(SCORP_CEF_SESS_HEADER, token!);
          }
          nextInit.headers = headers;
        }
        if (typeof input === "string") {
          return originalFetch(url.toString(), nextInit);
        }
        if (input instanceof URL) {
          return originalFetch(url, nextInit);
        }
        return originalFetch(new Request(url.toString(), input), nextInit);
      } catch {
        return originalFetch(input, init);
      }
    };

    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
      win[FETCH_PATCH_KEY] = Math.max(0, (win[FETCH_PATCH_KEY] ?? 1) - 1);
      if ((win[FETCH_PATCH_KEY] ?? 0) === 0) {
        window.fetch = originalFetch;
      }
    };
    };

    let teardown: (() => void) | undefined;
    void run().then((fn) => {
      teardown = fn;
    });

    return () => {
      cancelled = true;
      teardown?.();
    };
  }, []);

  return null;
}