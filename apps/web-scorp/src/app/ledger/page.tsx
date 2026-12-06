import { requireMinRole } from "@/lib/session";
import { hasLedgerGateCookie } from "@/lib/ledger-gate";
import { redirect } from "next/navigation";
import { SiteRole } from "@khalandras/db-scorp";

export default async function LedgerHomePage() {
  await requireMinRole(SiteRole.ASSISTANT);
  if (!(await hasLedgerGateCookie())) redirect("/ledger/unlock");

  return <div className="flex h-full min-h-0 flex-1 flex-col" />;
}