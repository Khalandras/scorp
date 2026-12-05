import {
  isProductHost,
  loginFallbackForHost,
  resolveHost,
  SITE_HOSTS,
  siteUrl,
  stripLegacyPrefix,
  type SiteHost,
} from "./hosts";

export function normalizeProductCallbackPath(path: string, host: SiteHost): string {
  if (!isProductHost(host)) return path;
  return stripLegacyPrefix(path, host);
}

export function buildAuthCallbackUrl(path: string, host: SiteHost): string {
  const normalized = normalizeProductCallbackPath(path, host);

  if (normalized.startsWith("http://") || normalized.startsWith("https://")) {
    return normalized;
  }

  if (isProductHost(host)) {
    return siteUrl(host, normalized);
  }

  return normalized;
}

export function resolveAuthCallbackUrl(
  path: string | null | undefined,
  requestHost: string | null | undefined,
  fallback = "/account",
): string {
  const host = resolveHost(requestHost ?? "");
  return buildAuthCallbackUrl(path ?? fallback, host);
}

export function isAllowedAuthRedirect(url: string, baseUrl: string): string {
  try {
    const target = url.startsWith("http") ? new URL(url) : new URL(url, baseUrl);

    if (target.pathname === "/login" && target.searchParams.has("error")) {
      const callbackUrl = target.searchParams.get("callbackUrl");
      if (callbackUrl) {
        try {
          const cbTarget = callbackUrl.startsWith("http")
            ? new URL(callbackUrl)
            : new URL(callbackUrl, baseUrl);
          const cbHost = resolveHost(cbTarget.hostname);
          if (isProductHost(cbHost)) {
            const loginOnApex = new URL("/login", SITE_HOSTS.apex.publicUrl);
            loginOnApex.search = target.search;
            return loginOnApex.toString();
          }
        } catch {
          // ignore invalid callbackUrl
        }
      }
    }

    const host = resolveHost(target.hostname);
    if (isProductHost(host) || host === "apex") {
      return target.toString();
    }
  } catch {
    // ignore invalid URL
  }

  if (url.startsWith("/")) {
    return new URL(url, baseUrl).toString();
  }

  return baseUrl;
}

export { loginFallbackForHost };
