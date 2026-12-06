import { LedgerLayoutClient } from "@/components/ledger/LedgerLayoutClient";
import { requireLedger, requireMinRole } from "@/lib/session";
import { SiteRole } from "@khalandras/db-scorp";

export default async function LedgerLayout({ children }: { children: React.ReactNode }) {
  await requireMinRole(SiteRole.ASSISTANT);
  const { user } = await requireLedger();

  return (
    <LedgerLayoutClient canWrite={Boolean(user.ledgerWrite)}>{children}</LedgerLayoutClient>
  );
}