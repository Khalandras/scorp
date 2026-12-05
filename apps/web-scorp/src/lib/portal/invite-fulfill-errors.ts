import { facadeInvitation } from "@/content/facade";

export function messageForInviteFulfillError(code: string | undefined): string {
  switch (code) {
    case "org_already_owned":
      return facadeInvitation.errorOrgAlreadyOwned;
    case "invite_expired":
      return facadeInvitation.errorExpired;
    case "invite_invalid":
      return facadeInvitation.errorInvalid;
    case "invite_misconfigured":
    case "org_not_found":
    case "claim_failed":
      return facadeInvitation.errorInvalid;
    case "credentials_required":
      return facadeInvitation.errorCredentialsRequired;
    default:
      return "Impossible d'activer cette invitation.";
  }
}