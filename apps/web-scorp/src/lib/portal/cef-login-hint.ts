export const CEF_HINT_PARAM = "cef_hint";

export type CefLoginHint =
  | "rej:creds"
  | "rej:empty"
  | "rej:form"
  | "rej:rate"
  | "rej:finish"
  | "rej:land";

export function appendCefHint(url: URL, hint: CefLoginHint): URL {
  url.searchParams.set(CEF_HINT_PARAM, hint);
  return url;
}