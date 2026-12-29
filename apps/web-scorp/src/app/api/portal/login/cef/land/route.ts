import {
  buildCefLandHopHtmlResponse,
  buildCefLandSessionResponse,
} from "@/lib/portal/cef-land-session-response";
import { preferScorpCefLoginFlowFromRequest } from "@/lib/scorp-cef-client";

/** Établit la session tablette puis hop HTML (CEF) ou 303 vers cef-entry. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next");
  const result = preferScorpCefLoginFlowFromRequest(request)
    ? await buildCefLandHopHtmlResponse(request, code, next)
    : await buildCefLandSessionResponse(request, code, next);
  return result.response;
}