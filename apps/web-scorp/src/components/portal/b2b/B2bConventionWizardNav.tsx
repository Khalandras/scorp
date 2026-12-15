"use client";

import { facadePortalB2b } from "@/content/facade";
import { PortalDocumentWizardNav } from "@/components/portal/PortalDocumentWizardShell";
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
  validate: facadePortalB2b.newSteps[2],
  documents: facadePortalB2b.newSteps[3],
};

export function B2bConventionWizardNav({
  activeStep,
  completedSteps,
  canOpen,
  onSelectStep,
  readOnly = false,
}: Props) {
  const steps = WIZARD_STEP_ORDER.map((id) => ({ id, label: stepLabels[id] }));
  return (
    <PortalDocumentWizardNav
      steps={steps}
      activeStep={activeStep}
      completedSteps={completedSteps}
      canOpen={canOpen}
      onSelectStep={onSelectStep}
      readOnly={readOnly}
      lockedTitle={facadePortalB2b.wizardStepLocked}
    />
  );
}