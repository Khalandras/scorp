import { auth } from "@/auth";
import { hasLedgerGateCookie } from "@/lib/ledger-gate";
import { hasMinRole } from "@/lib/session";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";

export async function assertLedgerGraphApiAccess(): Promise<boolean> {
  const session = await auth();
  if (!session?.user?.id) return false;
  const user = await scorpDb.user.findUnique({ where: { id: session.user.id } });
  if (!user?.ledgerAccess) return false;
  if (!hasMinRole(user.siteRole, SiteRole.ASSISTANT)) return false;
  if (!(await hasLedgerGateCookie())) return false;
  return true;
}