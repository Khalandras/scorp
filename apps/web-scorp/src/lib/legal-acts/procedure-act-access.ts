import { assertMatterAccess, canViewAllMatters, isStaffMatterUser, type MatterAccessUser } from "@/lib/matter-access";
import { clientActState, isClientOriginAct } from "@/lib/legal-acts/client-act-state";
import type { ProcedureAct } from "@khalandras/db-scorp";

export function requireStaffForLegalActs(user: MatterAccessUser): boolean {
  return isStaffMatterUser(user);
}

export async function canAccessProcedureAct(
  user: MatterAccessUser,
  act: Pick<
    ProcedureAct,
    "matterId" | "createdByUserId" | "paramsJson" | "clientContributeClosedAt" | "status"
  >,
): Promise<boolean> {
  if (!isStaffMatterUser(user)) return false;
  if (isClientOriginAct(act)) {
    // Le brouillon d'un client reste privé tant qu'il ne l'a pas remis au cabinet.
    if (clientActState(act) === "draft") return false;
    if (!act.matterId) return true;
  }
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