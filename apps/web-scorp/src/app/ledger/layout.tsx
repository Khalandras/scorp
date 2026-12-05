import { LedgerLayoutClient } from "@/components/ledger/LedgerLayoutClient";

export default function LedgerLayout({ children }: { children: React.ReactNode }) {
  return <LedgerLayoutClient>{children}</LedgerLayoutClient>;
}
