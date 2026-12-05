"use client";

import { facadePortalB2b } from "@/content/facade";
import {
  WIZARD_STEP_ORDER,
  type WizardStepId,
} from "@/lib/b2b/b2b-convention-wizard";

type Props = {
  activeStep: WizardStepId;
  completedSteps: Set<WizardStepId>;
  canOpen: (step: WizardStepId) => boolean;
  onSelectStep?: (step: WizardStepId) => void;
  readOnly?: boolean;
};

const stepLabels: Record<WizardStepId, string> = {
  partner: facadePortalB2b.newSteps[0],
  content: facadePortalB2b.newSteps[1],
  signature: facadePortalB2b.newSteps[2],
  finalize: facadePortalB2b.newSteps[3],
  documents: facadePortalB2b.newSteps[4],
};

export function B2bConventionWizardNav({
  activeStep,
  completedSteps,
  canOpen,
  onSelectStep,
  readOnly = false,
}: Props) {
  return (
    <ol className="flex flex-wrap gap-2 text-xs text-[var(--scorp-muted)]" aria-label="Étapes du contrat">
      {WIZARD_STEP_ORDER.map((stepId, i) => {
        const isActive = stepId === activeStep;
        const isDone = completedSteps.has(stepId);
        const locked = !canOpen(stepId);
        const clickable = !readOnly && onSelectStep && !locked;

        return (
          <li key={stepId} className="flex items-center gap-2">
            <button
              type="button"
              disabled={!clickable}
              onClick={() => clickable && onSelectStep(stepId)}
              className={`flex items-center gap-2 rounded border px-2 py-1 transition-colors ${
                isActive
                  ? "border-[var(--scorp-gold)] text-[var(--scorp-gold)]"
                  : isDone
                    ? "border-emerald-900/40 text-emerald-100"
                    : locked
                      ? "cursor-not-allowed border-[var(--scorp-border)] opacity-50"
                      : "border-[var(--scorp-border)] hover:border-[var(--scorp-gold)]/40"
              }`}
              title={locked ? facadePortalB2b.wizardStepLocked : undefined}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] ${
                  isActive ? "border-[var(--scorp-gold)]" : ""
                }`}
              >
                {i + 1}
              </span>
              <span>{stepLabels[stepId]}</span>
            </button>
            {i < WIZARD_STEP_ORDER.length - 1 ? (
              <span className="hidden text-[var(--scorp-border)] sm:inline" aria-hidden>
                →
              </span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}