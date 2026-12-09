import { OnboardingAffiliationWorkspace } from "@/components/portal/onboarding/OnboardingAffiliationWorkspace";
import { facadeGate } from "@/content/facade";
import { requireUser } from "@/lib/session";

export default async function OnboardingPage() {
  const { user } = await requireUser();
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <p className="text-xs uppercase tracking-[0.25em] text-[var(--scorp-gold)]">Espace interne</p>
      <h1 className="font-display mt-3 text-3xl text-white">Accréditation & affiliation</h1>
      <p className="mt-3 text-sm text-[var(--scorp-muted)]">{facadeGate.onboardingDescription}</p>
      <div className="mt-10">
        <OnboardingAffiliationWorkspace defaultDisplayName={user.profile?.displayName ?? ""} />
      </div>
    </div>
  );
}