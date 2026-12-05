import { MatterOrigin, SiteRole, scorpDb } from "@khalandras/db-scorp";
import {
  assertMatterAccess,
  canViewAllMatters,
  isStaffMatterUser,
  type MatterAccessUser,
} from "@/lib/matter-access";
import { hasMinRole } from "@/lib/session";
import { notFound } from "next/navigation";

export async function assertCommisMatter(matterId: string): Promise<{ id: string; origin: MatterOrigin }> {
  const matter = await scorpDb.matter.findUnique({
    where: { id: matterId },
    select: { id: true, origin: true },
  });
  if (!matter || matter.origin !== MatterOrigin.COMMIS_OFFICE) notFound();
  return matter;
}

export function canEditCommisPresence(user: MatterAccessUser): boolean {
  return isStaffMatterUser(user) && hasMinRole(user.siteRole, SiteRole.ASSISTANT);
}

export function canViewCommisBordereau(user: MatterAccessUser): boolean {
  return canViewAllMatters(user);
}

export async function assertCommisPresenceMatterAccess(
  user: MatterAccessUser,
  matterId: string,
): Promise<void> {
  await assertMatterAccess(user, matterId);
  await assertCommisMatter(matterId);
}

export async function loadCommisPresenceForAccess(presenceId: string) {
  return scorpDb.commisPresence.findUnique({
    where: { id: presenceId },
    select: { id: true, matterId: true, matter: { select: { origin: true } } },
  });
}

export async function assertCommisPresenceEditAccess(
  user: MatterAccessUser,
  presenceId: string,
): Promise<{ presenceId: string; matterId: string }> {
  if (!canEditCommisPresence(user)) notFound();
  const row = await loadCommisPresenceForAccess(presenceId);
  if (!row || row.matter.origin !== MatterOrigin.COMMIS_OFFICE) notFound();
  await assertMatterAccess(user, row.matterId);
  return { presenceId: row.id, matterId: row.matterId };
}