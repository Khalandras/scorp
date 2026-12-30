/** Détecte un navigateur in-game FiveM / tablette CEF pour le flux login dédié. */
export function isScorpCefBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return isScorpCefUserAgent(navigator.userAgent);
}

export function isScorpCefUserAgent(userAgent: string | null): boolean {
  if (!userAgent) return false;
  const ua = userAgent.toLowerCase();
  if (ua.includes("citizenfx") || ua.includes("cfx.re") || ua.includes("fivem")) return true;
  if (ua.includes("nui") && ua.includes("chromium")) return true;
  return false;
}

export type CefLoginFlowHints = {
  tabletQuery?: boolean;
  /** Champ caché du formulaire POST CEF (SSR a rendu le flux tablette). */
  cefLoginIntent?: boolean;
};

/** Branche 303 sans hop HTML : /login/cef?desktop=1 → cefLoginIntent=0 dans le form. */
export function isCefLoginDesktopBranch(searchParams: { desktop?: string | null }): boolean {
  return searchParams.desktop === "1";
}

/** Flux login tablette (POST CEF) : UA / query / header uniquement, pas SCORP_AUTH_CEF_COMPAT. */
export function useCefLoginFlow(headerList: Headers, opts?: { tabletQuery?: boolean }): boolean {
  return preferScorpCefLoginFlow(headerList, opts);
}

export function preferScorpCefLoginFlow(headerList: Headers, opts?: CefLoginFlowHints): boolean {
  if (opts?.cefLoginIntent) return true;
  if (opts?.tabletQuery) return true;
  if (isScorpCefUserAgent(headerList.get("user-agent"))) return true;
  if (headerList.get("x-scorp-client")?.toLowerCase() === "tablet") return true;
  return false;
}

/** CSP frame-ancestors et embed NUI : inclut iframe sans forcer le redirect login PC. */
export function preferScorpNuiEmbedContext(
  headerList: Headers,
  opts?: CefLoginFlowHints & { tabletQuery?: boolean },
): boolean {
  if (preferScorpCefLoginFlow(headerList, opts)) return true;
  const dest = headerList.get("sec-fetch-dest");
  return dest === "iframe" || dest === "embed";
}

/** Contexte CEF sur une Request HTTP (GET login, POST cef, cookies SameSite). */
export function preferScorpCefLoginFlowFromRequest(request: Request): boolean {
  const url = new URL(request.url);
  return preferScorpCefLoginFlow(request.headers, {
    tabletQuery: url.searchParams.get("tablet") === "1",
  });
}