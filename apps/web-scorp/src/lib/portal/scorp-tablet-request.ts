import { preferScorpCefLoginFlow } from "@/lib/scorp-cef-client";

export type ScorpTabletRequestHints = {
  tabletQuery?: boolean;
};

/** Tablette CEF ou viewport jeu : UI allégée, pas de fades bloquants. */
export function preferScorpTabletUiFromHeaders(
  headerList: Headers,
  hints?: ScorpTabletRequestHints,
): boolean {
  return preferScorpCefLoginFlow(headerList, {
    tabletQuery: hints?.tabletQuery,
  });
}

export function preferScorpTabletUiFromSearchParams(
  headerList: Headers,
  searchParams: URLSearchParams,
): boolean {
  return preferScorpTabletUiFromHeaders(headerList, {
    tabletQuery: searchParams.get("tablet") === "1",
  });
}