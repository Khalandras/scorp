import { SiteRole } from "@khalandras/db-scorp";

export const SITE_ROLE_LABELS: Record<SiteRole, string> = {
  VISITOR: "Visiteur",
  CLIENT: "Client",
  ASSISTANT: "Collaborateur",
  MANAGER: "Direction",
  CEO: "CEO",
};

export const STAFF_ASSIGNABLE_ROLES: SiteRole[] = [
  SiteRole.VISITOR,
  SiteRole.CLIENT,
  SiteRole.ASSISTANT,
  SiteRole.MANAGER,
];

export const CEO_EXTRA_ROLES: SiteRole[] = [SiteRole.CEO];

export function rolesForStaff(actorIsCeo: boolean): SiteRole[] {
  return actorIsCeo ? [...STAFF_ASSIGNABLE_ROLES, ...CEO_EXTRA_ROLES] : STAFF_ASSIGNABLE_ROLES;
}
