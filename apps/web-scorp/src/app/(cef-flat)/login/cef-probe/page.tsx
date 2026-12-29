import Link from "next/link";
import { headers, cookies } from "next/headers";
import type { Session } from "next-auth";
import { auth as scorpAuth } from "@/auth";
import { getScorpServerSession } from "@/lib/portal/scorp-server-session";
import { getScorpAuthToken, scorpAuthSecureCookie } from "@/lib/middleware-auth-token";
import { NextRequest } from "next/server";
import { useCefLoginFlow, isScorpCefUserAgent } from "@/lib/scorp-cef-client";
import { scorpAuthCefCompat, scorpSessionCookieNameCandidates } from "@/lib/scorp-auth-cookies";
import { cookieAuthPayloadFromRequest } from "@/lib/portal/scorp-cookie-auth-payload";
import { SCORP_CEF_SESS_HEADER, SCORP_CEF_SESS_QUERY } from "@/lib/portal/scorp-cef-sess-constants";
import { jwtSessionVersionValid } from "@/lib/portal/scorp-session-version";
import { scorpCefCookieProfileLabel } from "@/lib/portal/scorp-cef-cookie-profile";
import {
  cefLoginPostLandMode,
  cefLoginPostLandModeEnvKey,
} from "@/lib/portal/cef-login-post-land-mode";
import { CefProbeClientStorage } from "@/components/auth/CefProbeClientStorage";
import {
  SCORP_CEF_ENTRY_PREFIX,
  SCORP_CEF_HANDOFF_HEADER,
  SCORP_CEF_HANDOFF_QUERY,
} from "@/lib/portal/scorp-cef-sess-constants";

export default async function CefProbePage() {
  const h = await headers();
  const jar = await cookies();
  const ua = h.get("user-agent");
  const headerBag = new Headers();
  h.forEach((value, key) => headerBag.set(key, value));
  const cefFlow = useCefLoginFlow(headerBag, {
    tabletQuery: false,
  });

  const pseudoReq = new NextRequest("https://scorp.khalandras.eu/login/cef-probe", {
    headers: headerBag,
  });

  let sessionErr: string | null = null;
  let authSession: Session | null = null;
  let portalSession: Session | null = null;
  try {
    authSession = await scorpAuth();
    portalSession = await getScorpServerSession();
  } catch {
    sessionErr = "lecture session impossible (auth ou base)";
  }

  let edgeToken: Awaited<ReturnType<typeof getScorpAuthToken>> = null;
  try {
    edgeToken = await getScorpAuthToken(pseudoReq);
  } catch {
    sessionErr = sessionErr ?? "JWT middleware illisible";
  }

  const secure = scorpAuthSecureCookie(pseudoReq);
  const sessionNames = scorpSessionCookieNameCandidates(secure);
  const presentCookies = sessionNames.filter((name) => jar.get(name)?.value);
  const allCookieNames = jar.getAll().map((c) => c.name);

  let cookiePayload: Awaited<ReturnType<typeof cookieAuthPayloadFromRequest>> = null;
  try {
    cookiePayload = await cookieAuthPayloadFromRequest(pseudoReq);
  } catch {
    sessionErr = sessionErr ?? "cookie auth illisible";
  }

  const cookieSv =
    cookiePayload?.sv === undefined || cookiePayload?.sv === null
      ? "(absent)"
      : String(cookiePayload.sv);
  let cookieSvOk = "n/a";
  if (cookiePayload?.sub) {
    try {
      cookieSvOk = (await jwtSessionVersionValid(String(cookiePayload.sub), cookiePayload))
        ? "oui"
        : "non (cookie périmé après logout)";
    } catch {
      cookieSvOk = "indisponible (base)";
    }
  }
  const carriedHeader = h.get(SCORP_CEF_SESS_HEADER)?.trim();
  const carriedQuery = pseudoReq.nextUrl.searchParams.get(SCORP_CEF_SESS_QUERY)?.trim();
  const handoffHeader = h.get(SCORP_CEF_HANDOFF_HEADER)?.trim();
  const handoffQuery = pseudoReq.nextUrl.searchParams.get(SCORP_CEF_HANDOFF_QUERY)?.trim();
  const carriedActive = Boolean(carriedHeader || carriedQuery || handoffHeader || handoffQuery);
  const misaligned = Boolean(authSession?.user?.id && !portalSession?.user?.id);
  const svFiniteOnCookie =
    typeof cookiePayload?.sv === "number" ||
    (typeof cookiePayload?.sv === "string" && Number.isFinite(Number.parseInt(cookiePayload.sv, 10)));

  return (
    <div className="mx-auto max-w-lg px-4 py-10 text-sm text-[var(--scorp-text)]">
      <h1 className="font-display text-2xl text-white">Sonde navigateur tablette</h1>
      <p className="mt-4 text-[var(--scorp-muted)]">
        Lecture serveur uniquement. Copie ces lignes si la connexion en jeu échoue encore.
      </p>
      {sessionErr ? (
        <p className="mt-4 rounded border border-amber-900/60 bg-amber-950/35 px-3 py-2 text-xs text-amber-100">
          {sessionErr}
        </p>
      ) : null}
      <dl className="mt-8 space-y-3 font-mono text-xs">
        <div>
          <dt className="text-[var(--scorp-muted)]">Flux login CEF recommandé</dt>
          <dd>{cefFlow ? "oui" : "non"}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">SCORP_AUTH_CEF_COMPAT (cookies)</dt>
          <dd>{scorpAuthCefCompat() ? "oui" : "non"}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">SCORP_CEF_COOKIE_PROFILE</dt>
          <dd>{scorpCefCookieProfileLabel(pseudoReq)}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">{cefLoginPostLandModeEnvKey()}</dt>
          <dd>{cefLoginPostLandMode()}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">Entrée portail attendue (tablette)</dt>
          <dd>
            GET /portal?{SCORP_CEF_HANDOFF_QUERY}=… ou {SCORP_CEF_ENTRY_PREFIX}/&lt;handoff&gt;
          </dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">Flux login attendu (tablette)</dt>
          <dd>
            POST /api/portal/login/cef → hop HTML (défaut) ou 303 /portal?{SCORP_CEF_HANDOFF_QUERY}=…
          </dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">Header x-scorp-client</dt>
          <dd>{h.get("x-scorp-client") ?? "(absent)"}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">UA FiveM / CitizenFX</dt>
          <dd>{isScorpCefUserAgent(ua) ? "oui" : "non"}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">Sec-Fetch-Dest</dt>
          <dd>{h.get("sec-fetch-dest") ?? "(absent)"}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">Session auth()</dt>
          <dd>{authSession?.user?.id ? `ok ${authSession.user.id}` : "absente"}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">Session portail (cookie ou header)</dt>
          <dd>{portalSession?.user?.id ? `ok ${portalSession.user.id}` : "absente"}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">JWT middleware</dt>
          <dd>{edgeToken?.sub ? `ok ${String(edgeToken.sub)}` : "absent"}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">Claim ledgerGate (JWT)</dt>
          <dd>{edgeToken?.ledgerGate ? "oui" : "non"}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">Claim cef (JWT middleware)</dt>
          <dd>{edgeToken?.cef ? "oui" : "non"}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">Claim sv (cookie)</dt>
          <dd>{cookieSv}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">sessionVersion cookie valide</dt>
          <dd>{cookieSvOk}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">Header {SCORP_CEF_SESS_HEADER}</dt>
          <dd>{carriedHeader ? "présent" : "(absent)"}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">Jeton porté actif (query ou header)</dt>
          <dd>{carriedActive ? "oui" : "non"}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">Décalignement auth vs portail</dt>
          <dd>
            {misaligned
              ? "oui (cookie Auth.js sans session portail valide)"
              : "non"}
          </dd>
        </div>
        {misaligned ? (
          <div className="rounded border border-amber-900/60 bg-amber-950/35 px-3 py-2 text-amber-100">
            <p className="text-[10px] uppercase tracking-wide text-amber-200/80">Action recommandée</p>
            <p className="mt-1 text-xs leading-relaxed">
              Sur la page login : « Réinitialiser la session », attendre le rechargement, puis se
              connecter. Si le cookie revient sans claim sv (
              {svFiniteOnCookie ? "présent ici" : "absent ici"}), le fantôme n’est pas encore purgé.
            </p>
          </div>
        ) : null}
        {cefFlow && allCookieNames.length === 0 ? (
          <div className="rounded border border-amber-900/60 bg-amber-950/35 px-3 py-2 text-amber-100">
            <p className="text-[10px] uppercase tracking-wide text-amber-200/80">Jar CEF</p>
            <p className="mt-1 text-xs leading-relaxed">
              Aucun cookie sur cette requête : fréquent en FiveM. Après login, l’URL doit passer par{" "}
              {SCORP_CEF_ENTRY_PREFIX}/… ; le filet sessionStorage prend le relais si le cookie ne
              tient pas.
            </p>
          </div>
        ) : null}
        <div>
          <dt className="text-[var(--scorp-muted)]">Header {SCORP_CEF_HANDOFF_HEADER}</dt>
          <dd>{handoffHeader ? "présent" : "(absent)"}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">Query {SCORP_CEF_HANDOFF_QUERY}</dt>
          <dd>{handoffQuery ? "présent" : "(absent)"}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">Cookies session reçus</dt>
          <dd>{presentCookies.length ? presentCookies.join(", ") : "aucun"}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">Tous cookies (noms)</dt>
          <dd>{allCookieNames.length ? allCookieNames.join(", ") : "aucun"}</dd>
        </div>
        <div>
          <dt className="text-[var(--scorp-muted)]">User-Agent (début)</dt>
          <dd className="break-all">{(ua ?? "").slice(0, 160)}</dd>
        </div>
      </dl>
      <CefProbeClientStorage />
      <p className="mt-8">
        <Link href="/login/cef" className="scorp-link">
          Connexion tablette
        </Link>
        {" · "}
        <Link href="/login?tablet=1&legacy=1" className="scorp-link">
          Login vitrine (debug)
        </Link>
      </p>
    </div>
  );
}