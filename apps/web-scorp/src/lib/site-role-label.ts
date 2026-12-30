import { SiteRole } from "@khalandras/db-scorp";

const LABELS: Record<SiteRole, string> = {
  VISITOR: "Visiteur",
  CLIENT: "Client",
  ASSISTANT: "Assistant juridique",
  MANAGER: "Responsable de cabinet",
  CEO: "Direction du cabinet",
};

export function siteRoleLabelFr(role: SiteRole, isCeo?: boolean): string {
  const base = LABELS[role] ?? role;
  if (isCeo && role !== SiteRole.CEO) {
    return `${base} (direction)`;
  }
  return base;
}