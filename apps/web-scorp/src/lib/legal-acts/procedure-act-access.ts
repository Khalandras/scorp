import { assertMatterAccess, canViewAllMatters, isStaffMatterUser, type MatterAccessUser } from "@/lib/matter-access";
import type { ProcedureAct } from "@khalandras/db-scorp";

export function requireStaffForLegalActs(user: MatterAccessUser): boolean {
  return isStaffMatterUser(user);
}

export async function canAccessProcedureAct(
  user: MatterAccessUser,
  act: Pick<ProcedureAct, "matterId" | "createdByUserId">,
): Promise<boolean> {
  if (!isStaffMatterUser(user)) return false;
  if (!act.matterId) {
    return act.createdByUserId === user.id || canViewAllMatters(user);
  }
  try {
    await assertMatterAccess(user, act.matterId);
    return true;
  } catch {
    return false;
  }
}