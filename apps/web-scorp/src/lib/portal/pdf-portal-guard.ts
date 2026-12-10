import { isContractsStaff } from "@/lib/contracts/access";
import type { User } from "@khalandras/db-scorp";

/** Bloque l'exposition PDF au portail standard (JPEG only en UI). */
export function portalPdfForbidden(user: Pick<User, "siteRole" | "isCeo" | "khandralasModerator">): boolean {
  return !isContractsStaff(user) && !user.isCeo;
}