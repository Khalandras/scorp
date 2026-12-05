export const OG_IMAGE_VERSION = "3";

export type SiteHost = "apex" | "nox" | "vox" | "forge" | "asgard" | "guildhub" | "scorp" | "culte" | "wirepot";

const APEX_HOST = "khalandras.eu";

const PRODUCT_HOSTS = new Set<SiteHost>(["nox", "vox", "forge", "asgard", "guildhub", "scorp", "culte", "wirepot"]);

export const PRODUCT_HOST_CONFIG: Record<
  Exclude<SiteHost, "apex">,
  { legacyPathPrefix: string; loginFallback: string }
> = {
  nox: { legacyPathPrefix: "/nox", loginFallback: "/dashboard" },
  vox: { legacyPathPrefix: "/voice", loginFallback: "/" },
  forge: { legacyPathPrefix: "/creation-numerique", loginFallback: "/" },
  asgard: { legacyPathPrefix: "", loginFallback: "/" },
  guildhub: { legacyPathPrefix: "/g", loginFallback: "/account" },
  scorp: { legacyPathPrefix: "", loginFallback: "/portal" },
  culte: { legacyPathPrefix: "", loginFallback: "/" },
  wirepot: { legacyPathPrefix: "", loginFallback: "/" },
};

export const SITE_HOSTS: Record<
  SiteHost,
  { hostname: string; publicUrl: string; productName: string; ogSegment?: string }
> = {
  apex: {
    hostname: APEX_HOST,
    publicUrl: "https://khalandras.eu",
    productName: "Khalandras",
    ogSegment: "",
  },
  nox: {
    hostname: "nox.khalandras.eu",
    publicUrl: "https://nox.khalandras.eu",
    productName: "Khalandras",
    ogSegment: "nox",
  },
  vox: {
    hostname: "vox.khalandras.eu",
    publicUrl: "https://vox.khalandras.eu",
    productName: "Vox",
    ogSegment: "vox",
  },
  forge: {
    hostname: "forge.khalandras.eu",
    publicUrl: "https://forge.khalandras.eu",
    productName: "Forge",
  },
  asgard: {
    hostname: "asgard.khalandras.eu",
    publicUrl: "https://asgard.khalandras.eu",
    productName: "Asgard",
  },
  guildhub: {
    hostname: "guildhub.khalandras.eu",
    publicUrl: "https://guildhub.khalandras.eu",
    productName: "GuildHub",
    ogSegment: "guildhub",
  },
  scorp: {
    hostname: "scorp.khalandras.eu",
    publicUrl: "https://scorp.khalandras.eu",
    productName: "S·CORP.",
    ogSegment: "scorp",
  },
  culte: {
    hostname: "culte.khalandras.eu",
    publicUrl: "https://culte.khalandras.eu",
    productName: "Brief Sinclair",
    ogSegment: "culte",
  },
  wirepot: {
    hostname: "wirepot.khalandras.eu",
    publicUrl: "https://wirepot.khalandras.eu",
    productName: "WIREPOT",
    ogSegment: "wirepot",
  },
};

export const APEX_ONLY_PREFIXES = ["/admin", "/ui", "/creation-numerique"] as const;

/** Segments sous app/vox/ exposés sur vox.khalandras.eu (ex. /tarifs → /vox/tarifs). */
export const VOX_PUBLIC_ROUTE_SEGMENTS = [
  "tarifs",
  "studios",
  "serveurs-rp",
  "youtube",
  "podcast",
  "jeu-video",
  "streamers",
] as const;

const VOX_ROUTE_ROOTS = new Set<string>([
  ...VOX_PUBLIC_ROUTE_SEGMENTS,
  "brief",
  "devis",
  "l",
  "p",
]);

/** Segments publics NÖX (hors portail membre protégé). */
export const NOX_PUBLIC_ROUTE_SEGMENTS = [
  "charte",
  "vitrine",
  "progression",
  "guild-retired",
] as const;

/** Segments URL reconnus sur nox.khalandras.eu (ex. /metiers → rewrite /nox/metiers). À mettre à jour à chaque nouveau dossier sous app/(member)/nox/. */
export const NOX_PORTAL_ROUTE_SEGMENTS = [
  "applications",
  "access",
  "dashboard",
  "roster",
  "raids",
  "debrief",
  "profile",
  "notes",
  "amelioration",
  "soiree",
  "bataillon-guilde",
  "officers",
  "intentions",
  "quartier",
  "carte",
  "metiers",
  "settings",
] as const;

/** Alias multi-tenant (routes /g/[slug]/*). */
export const GUILD_PORTAL_ROUTE_SEGMENTS = NOX_PORTAL_ROUTE_SEGMENTS;

const NOX_ROUTE_ROOTS = new Set<string>([
  ...NOX_PORTAL_ROUTE_SEGMENTS,
  ...NOX_PUBLIC_ROUTE_SEGMENTS,
]);

export function normalizeHostname(host: string | null | undefined): string {
  if (!host) return APEX_HOST;
  return host.split(":")[0].toLowerCase().replace(/^www\./, "");
}

export function resolveHost(hostname: string): SiteHost {
  const normalized = normalizeHostname(hostname);

  if (normalized === SITE_HOSTS.nox.hostname) return "nox";
  if (normalized === SITE_HOSTS.vox.hostname) return "vox";
  if (normalized === SITE_HOSTS.forge.hostname) return "forge";
  if (normalized === SITE_HOSTS.asgard.hostname) return "asgard";
  if (normalized === SITE_HOSTS.guildhub.hostname) return "guildhub";
  if (normalized === SITE_HOSTS.scorp.hostname) return "scorp";
  if (normalized === "scorp.khalandras.eu") return "scorp";
  if (normalized === "kingston.khalandras.eu") return "scorp";
  if (normalized === "seocorp.khalandras.eu") return "scorp";
  if (normalized === SITE_HOSTS.culte.hostname) return "culte";
  if (normalized === SITE_HOSTS.wirepot.hostname) return "wirepot";

  return "apex";
}

export function isProductHost(host: SiteHost): host is Exclude<SiteHost, "apex"> {
  return PRODUCT_HOSTS.has(host);
}

export function stripLegacyPrefix(path: string, host: SiteHost): string {
  if (!isProductHost(host)) return path;

  const prefix = PRODUCT_HOST_CONFIG[host].legacyPathPrefix;
  if (!prefix) return path;

  if (path === prefix || path === `${prefix}/`) return "/";
  if (path.startsWith(`${prefix}/`)) return path.slice(prefix.length);
  return path;
}

export function loginFallbackForHost(host: SiteHost): string {
  if (isProductHost(host)) return PRODUCT_HOST_CONFIG[host].loginFallback;
  return "/account";
}

export function isAuthRoute(pathname: string): boolean {
  return (
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname === "/api/auth" ||
    pathname.startsWith("/api/auth/")
  );
}

export function siteUrl(host: SiteHost, path = ""): string {
  const base = SITE_HOSTS[host].publicUrl;
  let normalized = path.startsWith("/") ? path : `/${path}`;
  normalized = stripLegacyPrefix(normalized, host) || "/";
  return normalized === "/" ? base : `${base}${normalized}`;
}

export function siteConfig(host: SiteHost) {
  const base = SITE_HOSTS[host];

  if (host === "nox") {
    return {
      ...base,
      allowedPathPrefixes: [
        "/",
        "/account",
        "/api/nox",
        "/api/embed",
        "/embed",
        "/login",
        "/api/auth",
      ],
      ogSegment: "nox" as const,
    };
  }

  if (host === "vox") {
    return {
      ...base,
      allowedPathPrefixes: [
        "/",
        "/account",
        "/admin",
        "/api/voice",
        "/api/crm",
        "/api/analytics",
        "/api/quote",
        "/login",
        "/api/auth",
      ],
      ogSegment: "vox" as const,
    };
  }

  return base;
}

export function getPublicUrl(host?: SiteHost, requestHost?: string | null): string {
  if (requestHost) {
    return siteConfig(resolveHost(requestHost)).publicUrl;
  }

  if (host) {
    return siteConfig(host).publicUrl;
  }

  return (
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.AUTH_URL ??
    SITE_HOSTS.apex.publicUrl
  ).replace(/\/$/, "");
}

export function noxPublicUrl(): string {
  return SITE_HOSTS.nox.publicUrl;
}

export function noxUrl(path = ""): string {
  return siteUrl("nox", path);
}

export function noxPathFromInternal(internalPath: string): string {
  if (internalPath === "/nox" || internalPath === "/nox/") return "/";
  if (internalPath.startsWith("/nox/")) return internalPath.slice(4);
  return internalPath;
}

export function noxInternalPath(cleanPath: string): string {
  if (cleanPath === "/" || cleanPath === "") return "/nox";
  if (cleanPath.startsWith("/nox")) return cleanPath;
  return `/nox${cleanPath}`;
}

/** Public URL path for a NÖX route — clean on nox host, /nox-prefixed on apex. */
export function noxPublicPath(path: string, host: SiteHost): string {
  const clean = noxPathFromInternal(path);
  return host === "nox" ? clean : noxInternalPath(clean);
}

export function noxLoginRedirect(path: string, host: SiteHost): string {
  return `/login?callbackUrl=${encodeURIComponent(noxPublicPath(path, host))}`;
}

export function rewriteNoxSubdomainPath(pathname: string): string | null {
  if (pathname === "/" || pathname === "") return "/nox";

  if (pathname === "/opengraph-image" || pathname === "/twitter-image" || pathname === "/season-intent-image") {
    return `/nox${pathname}`;
  }

  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/embed") ||
    pathname === "/login" ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/api/auth")
  ) {
    return null;
  }

  const [firstSegment] = pathname.split("/").filter(Boolean);
  if (firstSegment && NOX_ROUTE_ROOTS.has(firstSegment)) {
    return noxInternalPath(pathname);
  }

  return null;
}

export function isApexOnlyPath(pathname: string): boolean {
  if (isVoxCommercialPath(pathname)) return false;
  return APEX_ONLY_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`) || pathname === prefix,
  );
}

export function isVoxCommercialPath(pathname: string): boolean {
  if (pathname === "/voice" || pathname.startsWith("/voice/")) return true;
  if (pathname.startsWith("/quote/") || pathname === "/quote") return true;
  if (pathname.startsWith("/t/")) return true;
  if (pathname.startsWith("/p/")) return true;
  if (pathname === "/admin/crm" || pathname.startsWith("/admin/crm/")) return true;
  if (pathname === "/admin/leads" || pathname.startsWith("/admin/leads/")) return true;
  if (pathname === "/admin/analytics" || pathname.startsWith("/admin/analytics/")) {
    return true;
  }
  return false;
}

export function voxPublicUrl(): string {
  return SITE_HOSTS.vox.publicUrl;
}

export function voxUrl(path = ""): string {
  return siteUrl("vox", path);
}

export function voxPathFromInternal(internalPath: string): string {
  if (internalPath === "/voice" || internalPath === "/voice/") return "/";
  if (internalPath.startsWith("/voice/")) return internalPath.slice(6);
  if (internalPath.startsWith("/vox/")) return internalPath.slice(4);
  if (internalPath.startsWith("/quote/")) return `/devis${internalPath.slice(6)}`;
  if (internalPath.startsWith("/t/")) return `/l${internalPath.slice(2)}`;
  return internalPath;
}

export function voxInternalPath(cleanPath: string): string {
  if (cleanPath === "/" || cleanPath === "") return "/voice";
  if (cleanPath === "/brief") return "/voice/brief";
  if (cleanPath.startsWith("/devis/")) return `/quote${cleanPath.slice(6)}`;
  if (cleanPath.startsWith("/l/")) return `/t${cleanPath.slice(2)}`;
  if (cleanPath.startsWith("/p/")) return cleanPath;
  const [first] = cleanPath.split("/").filter(Boolean);
  if (first && (VOX_PUBLIC_ROUTE_SEGMENTS as readonly string[]).includes(first)) {
    return `/vox${cleanPath}`;
  }
  if (cleanPath.startsWith("/voice")) return cleanPath;
  return `/voice${cleanPath}`;
}

export function voxPublicPath(path: string, host: SiteHost): string {
  const clean = voxPathFromInternal(path);
  return host === "vox" ? clean : voxInternalPath(clean);
}

export function rewriteVoxSubdomainPath(pathname: string): string | null {
  if (pathname === "/" || pathname === "") return "/voice";

  if (pathname === "/opengraph-image" || pathname === "/twitter-image") {
    return "/vox/opengraph-image";
  }

  if (
    pathname.startsWith("/api/") ||
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/account")
  ) {
    return null;
  }

  if (pathname === "/brief" || pathname.startsWith("/brief?")) {
    return pathname.startsWith("/brief?") ? `/voice${pathname}` : "/voice/brief";
  }

  const segments = pathname.split("/").filter(Boolean);
  const [first, second] = segments;

  if (first === "devis" && second) return `/quote/${second}`;
  if (first === "l" && second) return `/t/${second}`;
  if (first === "p" && second) return `/p/${second}`;

  if (first && (VOX_PUBLIC_ROUTE_SEGMENTS as readonly string[]).includes(first)) {
    return `/vox/${pathname.replace(/^\//, "")}`;
  }

  if (first && VOX_ROUTE_ROOTS.has(first)) {
    return voxInternalPath(pathname);
  }

  if (pathname.startsWith("/voice")) {
    return pathname;
  }

  return null;
}

export function isApexVoiceRedirectPath(pathname: string): boolean {
  if (pathname === "/voice" || pathname.startsWith("/voice/")) return true;
  if (pathname.startsWith("/quote/")) return true;
  if (pathname.startsWith("/t/")) return true;
  if (pathname.startsWith("/p/")) return true;
  if (pathname === "/admin/crm" || pathname.startsWith("/admin/crm/")) return true;
  if (pathname === "/admin/leads" || pathname.startsWith("/admin/leads/")) return true;
  if (pathname === "/admin/analytics") return true;
  return false;
}

export function apexToVoxRedirectPath(pathname: string): string {
  if (pathname.startsWith("/quote/")) {
    return voxPathFromInternal(pathname);
  }
  if (pathname.startsWith("/t/")) {
    return voxPathFromInternal(pathname);
  }
  if (pathname.startsWith("/voice")) {
    return voxPathFromInternal(pathname);
  }
  return pathname;
}

export function isPublicNoxInternalPath(pathname: string): boolean {
  if (pathname === "/nox" || pathname === "/nox/") return true;
  if (
    pathname.endsWith("/opengraph-image") ||
    pathname.endsWith("/twitter-image") ||
    pathname.endsWith("/season-intent-image")
  ) {
    return true;
  }
  if (pathname === "/nox/guild-retired" || pathname.startsWith("/nox/guild-retired")) {
    return true;
  }
  if (pathname === "/nox/access" || pathname.startsWith("/nox/access")) {
    return true;
  }
  if (pathname === "/nox/charte" || pathname.startsWith("/nox/charte/")) {
    return true;
  }
  if (pathname === "/nox/vitrine" || pathname.startsWith("/nox/vitrine/")) {
    return true;
  }
  if (pathname === "/nox/progression" || pathname.startsWith("/nox/progression")) {
    return true;
  }
  return false;
}

export function isProtectedNoxInternalPath(pathname: string): boolean {
  if (!pathname.startsWith("/nox/")) return false;
  return !isPublicNoxInternalPath(pathname);
}

export function guildhubPublicUrl(): string {
  return SITE_HOSTS.guildhub.publicUrl;
}

export function guildhubUrl(path = ""): string {
  return siteUrl("guildhub", path);
}

export function guildhubPathFromInternal(internalPath: string): string {
  if (internalPath === "/guildhub" || internalPath === "/guildhub/") return "/";
  if (internalPath.startsWith("/guildhub/")) return internalPath.slice("/guildhub".length);
  return internalPath;
}

export function guildhubInternalPath(cleanPath: string): string {
  if (cleanPath === "/" || cleanPath === "") return "/guildhub";
  if (cleanPath.startsWith("/guildhub")) return cleanPath;
  return `/guildhub${cleanPath.startsWith("/") ? cleanPath : `/${cleanPath}`}`;
}

export function guildhubPublicPath(path: string, host: SiteHost): string {
  const internal = path.startsWith("/guildhub") ? path : guildhubInternalPath(path);
  const clean = guildhubPathFromInternal(internal);
  return host === "guildhub" ? clean : guildhubInternalPath(clean);
}

export function openGraphInternalImagePath(host: SiteHost): string {
  const segment = SITE_HOSTS[host].ogSegment;
  const version = `v=${OG_IMAGE_VERSION}`;
  if (segment === undefined || segment === "") {
    return `/opengraph-image?${version}`;
  }
  return `/${segment}/opengraph-image?${version}`;
}

export type GuildTenantPath = {
  slug: string;
  restPath: string;
};

export function isGuildTenantPath(pathname: string): boolean {
  return parseGuildTenantPath(pathname) !== null;
}

export function parseGuildTenantPath(pathname: string): GuildTenantPath | null {
  const match = pathname.match(/^\/g\/([^/]+)(\/.*)?$/);
  if (!match) return null;
  const slug = match[1];
  const rest = match[2] ?? "";
  return { slug, restPath: rest || "/" };
}

export function guildTenantToInternal(slug: string, restPath: string): string {
  const clean = restPath === "/" || restPath === "" ? "" : restPath;
  return `/nox${clean}`;
}

const GUILD_TENANT_RBAC_SETTINGS =
  /^\/settings\/(members|roles|connectors)(\/|$)/;

export function isGuildTenantRbacSettingsPath(restPath: string): boolean {
  return GUILD_TENANT_RBAC_SETTINGS.test(restPath);
}

export function guildApiToInternal(slug: string, restPath: string): string {
  const clean = restPath.startsWith("/") ? restPath : `/${restPath}`;
  if (clean === "/" || clean === "") return "/api/nox";
  return `/api/nox${clean}`;
}

export const GUILDHUB_PUBLIC_PATHS = ["/don"] as const;

export function isGuildhubPublicPath(pathname: string): boolean {
  return GUILDHUB_PUBLIC_PATHS.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function rewriteGuildhubHostPath(pathname: string): string | null {
  if (pathname === "/" || pathname === "") return "/guildhub";

  if (pathname === "/opengraph-image" || pathname === "/twitter-image") {
    return "/guildhub/opengraph-image";
  }

  if (isGuildhubPublicPath(pathname)) return pathname;
  if (pathname === "/onboarding" || pathname.startsWith("/onboarding/")) {
    return pathname === "/onboarding" ? "/guildhub/onboarding" : `/guildhub${pathname}`;
  }
  if (
    pathname.startsWith("/fonctionnalites/") ||
    pathname === "/demo" ||
    pathname === "/tarifs" ||
    pathname === "/faq"
  ) {
    return `/guildhub${pathname}`;
  }
  if (pathname.startsWith("/g/")) return null;
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/account") ||
    pathname.startsWith("/_next")
  ) {
    return null;
  }
  return null;
}

export function patchnotesSiteUrl(scope?: string | null): string {
  if (!scope) return SITE_HOSTS.apex.publicUrl;

  switch (scope) {
    case "nox":
    case "debrief":
    case "guild-hub":
    case "guild":
    case "roster":
    case "raids":
    case "applications":
    case "recruitment":
    case "wcl":
    case "raid-debrief":
    case "guildhub":
    case "bot":
      return SITE_HOSTS.nox.publicUrl;
    case "vox":
    case "voice":
    case "crm":
    case "commercial":
      return SITE_HOSTS.vox.publicUrl;
    default:
      return SITE_HOSTS.apex.publicUrl;
  }
}
