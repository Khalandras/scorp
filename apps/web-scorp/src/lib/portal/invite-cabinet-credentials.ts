import { PortalInviteKind } from "@khalandras/db-scorp";

export type CabinetCredentialUser = {
  loginUsername: string | null;
  passwordHash: string | null;
};

export function inviteKindRequiresCabinetCredentials(kind: PortalInviteKind): boolean {
  return kind === PortalInviteKind.EMPLOYER_OWNER || kind === PortalInviteKind.ORG_B2B_SIGNER;
}

export function userHasCabinetCredentials(user: CabinetCredentialUser): boolean {
  return Boolean(user.loginUsername?.trim() && user.passwordHash);
}

export function cabinetCredentialsErrorForUser(user: CabinetCredentialUser): "credentials_required" | null {
  if (userHasCabinetCredentials(user)) return null;
  return "credentials_required";
}