import { cookies, headers } from "next/headers";
import { isProductHost, resolveHost, type SiteHost } from "./hosts";

export const SITE_HOST_COOKIE = "kh_site_host";

function resolveHostFromHeaders(headerList: Headers): SiteHost {
  return resolveHost(
    headerList.get("x-forwarded-host") ??
      headerList.get("x-site-host") ??
      headerList.get("host") ??
      "",
  );
}

function configuredProductHost(): SiteHost | null {
  const raw = process.env.SITE_PRODUCT_HOST?.trim();
  if (!raw || !isProductHost(raw as SiteHost)) return null;
  return raw as SiteHost;
}

/** Host réel de la requête HTTP (layout, metadata). Le cookie produit ne doit pas écraser l'apex. */
export async function getRequestSiteHost(): Promise<SiteHost> {
  const headerList = await headers();
  const fromHeaders = resolveHostFromHeaders(headerList);
  if (fromHeaders !== "apex") return fromHeaders;

  const configured = configuredProductHost();
  if (configured) return configured;

  return "apex";
}

/** Host pour les redirects auth : fallback cookie produit si la requête arrive sur l'apex. */
export async function getAuthSiteHost(): Promise<SiteHost> {
  const headerList = await headers();
  const fromHost = resolveHostFromHeaders(headerList);
  if (fromHost !== "apex") return fromHost;

  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(SITE_HOST_COOKIE)?.value;
  if (cookieValue && isProductHost(cookieValue as SiteHost)) {
    return cookieValue as SiteHost;
  }

  return "apex";
}
