import { requireLedger, requireUser } from "@/lib/session";
import { SiteRole } from "@khalandras/db-scorp";
import { hasLedgerGateCookie } from "@/lib/ledger-gate";
import { LedgerUnlockGateGuard } from "@/components/ledger/LedgerUnlockGateGuard";
import { LedgerGateBoot } from "@/components/ledger/LedgerGateBoot";
import { LedgerGateCrt } from "@/components/ledger/LedgerGateCrt";
import { LedgerGateRestrictedChrome } from "@/components/ledger/LedgerGateRestrictedChrome";
import { LedgerUnlockFlow } from "@/components/ledger/LedgerUnlockFlow";

export default async function LedgerUnlockPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string }>;
}) {
  await requireLedger();
  const { session, user } = await requireUser();
  const showConfigHint =
    Boolean(session.isMod) || user.khandralasModerator || user.siteRole === SiteRole.CEO;
  const gateOpen = await hasLedgerGateCookie();
  const { err } = await searchParams;
  const gateConfigured = Boolean(process.env.LEDGER_GATE_SECRET?.trim());

  let errMessage: string | null = null;
  if (err === "key") errMessage = "Phrase incorrecte.";
  else if (err === "config") errMessage = "Coffre non configuré côté serveur.";

  return (
    <LedgerUnlockGateGuard gateOpen={gateOpen}>
      <LedgerGateRestrictedChrome />
      <LedgerGateBoot />
      <LedgerGateCrt />
      <div className="relative z-[4] mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
        {!gateConfigured && showConfigHint ? (
          <p className="mb-4 rounded border border-[var(--ledger-accent)]/40 bg-[color-mix(in_srgb,var(--ledger-accent)_6%,transparent)] px-3 py-2 text-xs text-[var(--ledger-muted)]">
            LEDGER_GATE_SECRET manquant dans l&apos;environnement du serveur.
          </p>
        ) : null}
        <LedgerUnlockFlow gateConfigured={gateConfigured} errMessage={errMessage} />
      </div>
    </LedgerUnlockGateGuard>
  );
}