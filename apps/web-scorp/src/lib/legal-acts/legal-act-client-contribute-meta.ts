import {
  isClientContributeInviteActive,
  publicLegalActContributeUrl,
} from "@/lib/legal-acts/legal-act-client-invite";
import { isClientContributeEnabled } from "@/lib/legal-acts/legal-act-client-scope";
import type { ProcedureAct } from "@khalandras/db-scorp";

export function legalActClientContributeMeta(
  act: Pick<
    ProcedureAct,
    | "templateKey"
    | "status"
    | "clientInviteToken"
    | "clientInviteExpiresAt"
    | "clientInviteLastAt"
    | "clientContributeClosedAt"
    | "sheetPageCount"
  >,
) {
  const enabled = isClientContributeEnabled(act.templateKey);
  const linkActive = isClientContributeInviteActive(act);
  return {
    clientContributeCatalogEnabled: enabled,
    clientInviteExpiresAt: act.clientInviteExpiresAt,
    clientInviteLastAt: act.clientInviteLastAt,
    clientContributeClosedAt: act.clientContributeClosedAt,
    clientInviteActive: linkActive,
    clientInviteUrl:
      linkActive && act.clientInviteToken ? publicLegalActContributeUrl(act.clientInviteToken) : null,
    clientContributeWarningJpegOpen:
      linkActive && act.sheetPageCount > 0 ? true : false,
  };
}