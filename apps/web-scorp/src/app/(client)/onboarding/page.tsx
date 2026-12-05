import Link from "next/link";
import { submitAccessRequest } from "@/app/actions";
import { OnboardingStepper } from "@/components/public/OnboardingStepper";
import { PublicPageHeader } from "@/components/public/PublicPageHeader";
import { facadeGate, facadeHudSystem, facadeLabels } from "@/content/facade";
import { requireUser } from "@/lib/session";

export default async function OnboardingPage() {
  const { user } = await requireUser();
  return (
    <>
      <PublicPageHeader
        kicker={facadeLabels.internalSpace}
        title="Demande d'accès"
        description={facadeGate.onboardingDescription}
        hud
        breadcrumb="onboarding"
        hudSector={facadeHudSystem.sectorGate}
      />
      <div className="mx-auto max-w-xl px-4 pb-20 pt-10">
        <div className="scorp-marble-surface p-8 md:p-10">
          <p className="text-sm text-[var(--scorp-muted)]">{facadeGate.onboardingInternal}</p>
          <p className="mt-3 text-xs leading-relaxed text-[var(--scorp-muted)]">{facadeGate.discordHint}</p>
          <OnboardingStepper />
          <form action={submitAccessRequest} className="flex flex-col gap-5">
            <label className="block text-sm">
              <span className="text-[var(--scorp-text)]">Nom professionnel affiché</span>
              <input
                name="displayName"
                className="scorp-field mt-2 w-full"
                required
                defaultValue={user.profile?.displayName ?? ""}
              />
            </label>
            <label className="block text-sm">
              <span className="text-[var(--scorp-text)]">Rôle demandé</span>
              <select name="roleRequested" className="scorp-field mt-2 w-full" defaultValue="CLIENT">
                <option value="CLIENT">Client</option>
                <option value="ASSISTANT">Collaborateur</option>
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-[var(--scorp-text)]">Motif</span>
              <textarea
                name="motive"
                rows={4}
                className="scorp-field mt-2 w-full"
                required
                placeholder="Présentation au cabinet, nature du dossier ou collaboration envisagée"
              />
            </label>
            <button type="submit" className="scorp-btn-primary mt-2 w-full sm:w-auto">
              Envoyer la demande
            </button>
          </form>
          <Link href="/portal" className="scorp-link mt-8 inline-block text-sm">
            Retour au portail
          </Link>
        </div>
      </div>
    </>
  );
}
