import { readCefSessFromSessionStorage } from "@/lib/ledger/prefer-ledger-reduced-graphics";
import { SCORP_CEF_SESS_HEADER } from "@/lib/portal/scorp-cef-sess-constants";

export type PortalPollFailureKind =
  | "session_invalid"
  | "transient"
  | "forbidden"
  | "other";

const SESSION_ERRORS = new Set([
  "session_invalid",
  "session_version_stale",
  "session_rejected",
  "unauthorized",
]);

export function classifyPortalPollFailure(
  status: number,
  body: { error?: string } | null,
): PortalPollFailureKind {
  const err = body?.error ?? "";
  if (status === 401 && SESSION_ERRORS.has(err)) return "session_invalid";
  if (status === 403 || err === "forbidden") return "forbidden";
  if (status >= 500) return "transient";
  if (status === 401) return "transient";
  return "other";
}

export async function readPortalJsonBody(res: Response): Promise<{ error?: string } | null> {
  try {
    return (await res.json()) as { error?: string };
  } catch {
    return null;
  }
}

export async function portalAuthedFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const headers = new Headers(init?.headers);
  const token = readCefSessFromSessionStorage();
  if (token && !headers.has(SCORP_CEF_SESS_HEADER)) {
    headers.set(SCORP_CEF_SESS_HEADER, token);
  }
  return fetch(input, {
    ...init,
    credentials: init?.credentials ?? "include",
    headers,
  });
}