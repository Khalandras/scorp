import { Suspense } from "react";
import { GateAccessTerminal } from "@/components/auth/GateAccessTerminal";
import { resolvePortalInviteByToken } from "@/lib/portal/resolve-portal-invite";
import { redirect } from "next/navigation";

export const metadata = {
  robots: { index: false, follow: false },
  title: "Création de compte · S·CORP.",
};

export default async function InscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const sp = await searchParams;
  const token = sp.token?.trim();

  if (token) {
    const resolved = await resolvePortalInviteByToken(token);
    if (!resolved.ok) {
      redirect(`/invitation/${encodeURIComponent(token)}`);
    }
  }

  return (
    <Suspense fallback={null}>
      <GateAccessTerminal initialInviteToken={token} defaultTab="register" />
    </Suspense>
  );
}