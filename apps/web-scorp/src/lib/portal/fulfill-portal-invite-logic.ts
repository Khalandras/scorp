export type InviteWelcomeKind = "dirigeant" | "b2b";

export function appendWelcomeQuery(path: string, welcome: InviteWelcomeKind): string {
  const qIndex = path.indexOf("?");
  const base = qIndex >= 0 ? path.slice(0, qIndex) : path;
  const query = qIndex >= 0 ? path.slice(qIndex + 1) : "";
  const params = new URLSearchParams(query);
  params.set("welcome", welcome);
  return `${base}?${params.toString()}`;
}

export function employerOwnerRedirectPath(employerOrgId: string): string {
  return appendWelcomeQuery(`/portal/tools/contracts/org/${employerOrgId}`, "dirigeant");
}

export function b2bSignerRedirectAfterClaim(baseRedirectPath: string): string {
  return appendWelcomeQuery(baseRedirectPath, "b2b");
}

export function b2bSignerDefaultRedirect(interOrgAgreementId: string | null | undefined): string {
  return interOrgAgreementId ? `/portal/conventions/${interOrgAgreementId}` : "/portal/conventions";
}