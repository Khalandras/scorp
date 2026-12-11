import { auth } from "@/auth";
import { assertLedgerGraphApiAccess } from "@/lib/ledger/require-ledger-api";
import { scorpDb } from "@khalandras/db-scorp";

export async function assertLedgerWriteApiAccess(): Promise<
  { ok: true; userId: string } | { ok: false; status: number }
> {
  if (!(await assertLedgerGraphApiAccess())) {
    return { ok: false, status: 404 };
  }
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, status: 401 };
  const user = await scorpDb.user.findUnique({ where: { id: userId }, select: { ledgerWrite: true } });
  if (!user?.ledgerWrite) return { ok: false, status: 403 };
  return { ok: true, userId };
}